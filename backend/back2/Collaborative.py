import numpy as np
import pandas as pd
from sklearn.decomposition import TruncatedSVD


class CollaborativeFilteringRecommender:
    """
    Recommends items using TruncatedSVD after mean-centering the data
    to provide personalized recommendations.
    """

    def __init__(self, n_components=50):
        self.n_components = n_components
        self.user_features = None
        self.item_features = None
        self.user_means = None
        self.item_ids = None
        self.user_ids = None
        self.original_ratings_pivot = None

    def fit(self, df, schema_map):
        """
        Pivots the data, de-means it, and fits the SVD model.

        Args:
            df (pd.DataFrame): Standardized dataframe.
            schema_map (dict): Dict with 'user_id', 'item_id', 'rating' keys.
        """
        # User-item matrix; NaN marks items the user has not rated.
        self.original_ratings_pivot = df.pivot_table(
            index=schema_map["user_id"],
            columns=schema_map["item_id"],
            values=schema_map["rating"],
        )
        n_users, n_items = self.original_ratings_pivot.shape
        # Adaptive component count avoids overfitting on small matrices.
        self.n_components = max(
            2,
            min(self.n_components, n_users - 1, n_items - 1, max(2, n_users // 2, n_items // 2)),
        )

        # De-mean per user before filling gaps, so "not rated" means "average for this user".
        self.user_means = self.original_ratings_pivot.mean(axis=1)
        demeaned = self.original_ratings_pivot.subtract(self.user_means, axis=0).fillna(0)

        svd = TruncatedSVD(n_components=self.n_components, random_state=42)
        self.user_features = svd.fit_transform(demeaned)
        self.item_features = svd.components_  # (n_components, n_items)
        self.user_ids = demeaned.index
        self.item_ids = demeaned.columns

    def recommend(self, user_id, n=10):
        """Ids of the top n items the user has not rated yet, by predicted rating."""
        if user_id not in self.user_ids:
            return []
        user_vector = self.user_features[self.user_ids.get_loc(user_id)]
        predicted = pd.Series(
            np.dot(user_vector, self.item_features) + self.user_means.loc[user_id],
            index=self.item_ids,
        )
        rated_items = self.original_ratings_pivot.loc[user_id].dropna().index
        return predicted.drop(rated_items, errors="ignore").sort_values(ascending=False).head(n).index.tolist()
