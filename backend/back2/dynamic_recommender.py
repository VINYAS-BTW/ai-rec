import json
import pickle

import mlflow.pyfunc
import numpy as np
import pandas as pd
from scipy.sparse import load_npz

from Collaborative import CollaborativeFilteringRecommender
from Content import ContentBasedRecommender
from ParameterDriven import ParameterDrivenRecommender

_RESERVED_INPUTS = ("n", "user_id", "item_title")
_BLANK_VALUES = ("", "nan", "none", "null")


def _load_pickle(path):
    with open(path, "rb") as f:
        return pickle.load(f)


def _is_blank(value) -> bool:
    return value is None or str(value).strip().lower() in _BLANK_VALUES


class MLflowRecommenderWrapper(mlflow.pyfunc.PythonModel):
    """
    Loads the artifacts saved during training and serves predictions for every
    model type: content, collaborative, parameter_driven and hybrid.

    Hybrid is a ParameterDrivenRecommender fitted on content joined with each
    item's mean rating, so both types share loading and prediction code.
    """

    def load_context(self, context):
        """Called by MLflow when the model is loaded."""
        artifacts = context.artifacts
        with open(artifacts["model_type_config"], "r") as f:
            config = json.load(f)
        self.model_type = config["model_type"]
        self.content_schema = config["schemas"].get("content", {})

        # Content rows are used to turn item ids into titles.
        self.content_df = pd.DataFrame()
        if "cb_data" in artifacts and self.content_schema:
            self.content_df = pd.read_csv(artifacts["cb_data"])
            id_col = self.content_schema.get("item_id")
            if id_col:
                self.content_df[id_col] = self.content_df[id_col].astype(str)

        if self.model_type in ("parameter_driven", "hybrid"):
            self.model = self._load_parameter_driven(artifacts)
        elif self.model_type == "content":
            self.model = self._load_content(artifacts)
        elif self.model_type == "collaborative":
            self.model = self._load_collaborative(artifacts)
        else:
            raise ValueError(f"Unknown model type: {self.model_type!r}")

    def _load_parameter_driven(self, artifacts) -> ParameterDrivenRecommender:
        schema = self.content_schema
        model = ParameterDrivenRecommender()
        model.df = pd.read_csv(artifacts["pd_data"])
        model.target_col = schema.get("target_column")
        if self.model_type == "hybrid":
            model.target_col = model.target_col or schema.get("item_title") or schema.get("item_id")
        model.column_transformer = _load_pickle(artifacts["pd_transformer"])

        # Take the column split from the fitted transformer: re-inferring dtypes from the
        # CSV can disagree with training (e.g. "001" is read back as a number).
        fitted = {name: list(cols) for name, _, cols in model.column_transformer.transformers_}
        model._numeric_cols = fitted.get("num", [])
        model._categorical_cols = fitted.get("cat", [])
        model.feature_cols = model._numeric_cols + model._categorical_cols
        for col in model._numeric_cols:
            values = pd.to_numeric(model.df[col], errors="coerce").fillna(0)
            model._numeric_means[col] = float(values.mean())

        matrix_path = artifacts["pd_feature_matrix"]
        model.feature_matrix_ = load_npz(matrix_path) if matrix_path.endswith(".npz") else np.load(matrix_path)
        return model

    def _load_content(self, artifacts) -> ContentBasedRecommender:
        model = ContentBasedRecommender()
        model.df = self.content_df
        model.schema_map = self.content_schema
        model.cosine_sim = _load_pickle(artifacts["cb_cosine_sim"])
        model.indices = _load_pickle(artifacts["cb_indices"])
        return model

    def _load_collaborative(self, artifacts) -> CollaborativeFilteringRecommender:
        model = CollaborativeFilteringRecommender()
        model.user_features = np.load(artifacts["cf_user_features"])
        model.item_features = np.load(artifacts["cf_item_features"])
        model.user_means = _load_pickle(artifacts["cf_user_means"])
        model.item_ids = _load_pickle(artifacts["cf_item_ids"])
        model.user_ids = _load_pickle(artifacts["cf_user_ids"])
        model.original_ratings_pivot = _load_pickle(artifacts["cf_pivot"])
        return model

    def _format_recs(self, item_ids: list) -> list:
        """Turn item ids into [{"item_id", "title"}], falling back to the id when no title is known."""
        ids = list(dict.fromkeys(str(i) for i in item_ids))
        id_col = self.content_schema.get("item_id")
        title_col = self.content_schema.get("item_title") or id_col
        titles = {}
        if id_col in self.content_df.columns and title_col in self.content_df.columns:
            rows = self.content_df[self.content_df[id_col].isin(ids)].drop_duplicates(id_col)
            titles = dict(zip(rows[id_col], rows[title_col].astype(str)))
        return [{"item_id": i, "title": titles.get(i, i)} for i in ids]

    def _build_feature_context(self, row, item_title) -> dict:
        """Feature filters from the request, or the seed item's own features for "similar to" requests."""
        if item_title:
            targets = self.model.df[self.model.target_col].astype(str).str.strip()
            match = self.model.df[targets == str(item_title).strip()]
            if not match.empty:
                seed = match.iloc[0]
                return {c: str(seed[c]).strip() for c in self.model.feature_cols if not _is_blank(seed[c])}
        return {k: v for k, v in row.items() if k not in _RESERVED_INPUTS and pd.notna(v) and str(v).strip()}

    def _recommend_targets(self, row, item_title, n: int):
        """Ranked target values for parameter_driven/hybrid, without the seed item."""
        feature_context = self._build_feature_context(row, item_title)
        seed = str(item_title).strip().lower() if item_title else None
        recs = [
            {"value": str(r["value"]).strip(), "score": float(r["score"])}
            for r in self.model.recommend(feature_context, n=n + 1)
        ]
        return feature_context, [r for r in recs if r["value"].lower() != seed][:n]

    def _target_values_to_item_ids(self, values: list) -> list:
        id_col = self.content_schema.get("item_id")
        target_col = self.model.target_col
        if id_col not in self.content_df.columns or target_col not in self.content_df.columns:
            return values
        targets = self.content_df[target_col].astype(str).str.strip()
        first_rows = self.content_df.assign(_target=targets).drop_duplicates("_target")
        id_by_target = dict(zip(first_rows["_target"], first_rows[id_col]))
        return [id_by_target.get(v, v) for v in values]

    def _predict_row(self, row) -> dict:
        user_id = row.get("user_id")
        item_title = row.get("item_title")
        n = int(row.get("n", 10))
        feature_context = None

        if self.model_type == "content":
            if not item_title:
                raise ValueError("item_title is required for content model.")
            recommendations = self._format_recs(self.model.recommend(item_title, n))
        elif self.model_type == "collaborative":
            if not user_id:
                raise ValueError("user_id is required for collaborative model.")
            recommendations = self._format_recs(self.model.recommend(str(user_id), n))
        else:
            feature_context, recommendations = self._recommend_targets(row, item_title, n)
            if self.model_type == "hybrid":
                values = [r["value"] for r in recommendations]
                recommendations = self._format_recs(self._target_values_to_item_ids(values))

        return {
            "input_item_title": str(item_title).strip() if item_title else None,
            "input_user_id": user_id if self.model_type == "collaborative" else None,
            "input_context": feature_context,
            "model_type": self.model_type,
            "recommendations": recommendations,
            "error": None,
        }

    def predict(self, context, model_input: pd.DataFrame):
        """Main MLflow entry point: one JSON string per input row."""
        results = []
        for _, row in model_input.iterrows():
            try:
                results.append(self._predict_row(row))
            except Exception as e:
                results.append({
                    "model_type": self.model_type,
                    "recommendations": None,
                    "error": str(e),
                })
        return pd.Series([json.dumps(r) for r in results])
