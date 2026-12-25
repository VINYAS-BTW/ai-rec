import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import linear_kernel


class ContentBasedRecommender:
    """Recommends items similar to a given item based on its content."""

    def __init__(self):
        self.cosine_sim = None
        self.tfidf_matrix = None  # sparse TF-IDF matrix; used for vector-store indexing
        self.indices = None
        self.df = None
        self.schema_map = {}

    def fit(self, df, schema_map):
        """
        Builds the TF-IDF and cosine similarity matrix from item features.

        Args:
            df (pd.DataFrame): The dataset.
            schema_map (dict): 'item_id', 'item_title' and 'feature_cols' keys.
        """
        feature_cols = [c for c in schema_map.get("feature_cols", []) if c and str(c).strip()]
        if not feature_cols:
            raise ValueError("Content model requires at least one feature column; none configured or all empty.")
        for col in feature_cols:
            if col not in df.columns:
                raise ValueError(f"Feature column '{col}' is not in the dataset. Columns: {list(df.columns)}")
        for key in ("item_id", "item_title"):
            col = schema_map.get(key)
            if not col or col not in df.columns:
                raise ValueError(f"Schema must have a valid '{key}' column in the dataset. Got: {col!r}")

        self.df = df
        self.schema_map = schema_map

        # One text "soup" per item; max_features bounds the vocabulary on large datasets.
        soup = df[feature_cols].fillna("").astype(str).agg(" ".join, axis=1)
        tfidf = TfidfVectorizer(stop_words="english", max_features=10000, sublinear_tf=True)
        self.tfidf_matrix = tfidf.fit_transform(soup)
        self.cosine_sim = linear_kernel(self.tfidf_matrix, self.tfidf_matrix)

        # item title -> row position (first row wins when a title is repeated)
        positions = pd.Series(range(len(df)), index=df[schema_map["item_title"]].astype(str))
        self.indices = positions[~positions.index.duplicated()]

    def recommend(self, item_title, n=10):
        """Ids of the n items most similar to the item with this title."""
        if item_title not in self.indices:
            return []
        idx = self.indices[item_title]
        if isinstance(idx, pd.Series):  # models trained before titles were de-duplicated
            idx = idx.iloc[0]
        scores = pd.Series(self.cosine_sim[idx]).drop(idx)
        top = scores.sort_values(ascending=False, kind="stable").head(n).index
        return self.df[self.schema_map["item_id"]].iloc[top].tolist()
