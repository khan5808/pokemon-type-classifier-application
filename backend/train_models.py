import json
import os
import re
from itertools import permutations

import joblib
import kagglehub
import numpy as np
import pandas as pd
from imblearn.combine import SMOTETomek
from imblearn.over_sampling import ADASYN, SMOTE
from sklearn.ensemble import ExtraTreesClassifier
from sklearn.model_selection import StratifiedGroupKFold


KAGGLE_DATASET = "shreyashautomation/pokemon-stats-dataset"
CSV_FILENAME = "pokemon_complete_stats.csv"
MODEL_DIR = os.path.join(os.path.dirname(__file__), "models")
TYPES = [
    "Normal", "Fire", "Water", "Electric", "Grass", "Ice", "Fighting",
    "Poison", "Ground", "Flying", "Psychic", "Bug", "Rock", "Ghost",
    "Dragon", "Dark", "Steel", "Fairy",
]
STATS = ["hp", "attack", "defense", "sp_attack", "sp_defense", "speed"]
PAIRS = list(permutations(STATS, 2))


def load_training_data():
    dataset_dir = kagglehub.dataset_download(KAGGLE_DATASET)
    csv_path = os.path.join(dataset_dir, CSV_FILENAME)
    if not os.path.isfile(csv_path):
        raise FileNotFoundError(
            f"Could not find {CSV_FILENAME!r} in the downloaded Kaggle dataset at {dataset_dir!r}."
        )
    raw = pd.read_csv(csv_path)
    raw.columns = [re.sub(r"[^a-z0-9]+", "_", str(c).strip().lower()).strip("_") for c in raw.columns]
    column_map = {
        "name": "name",
        "pokedex": "id",
        "type_1": "type_1",
        "type_2": "type_2",
        "hp": "hp",
        "attack": "attack",
        "defense": "defense",
        "sp_attack": "special_attack",
        "sp_defense": "special_defense",
        "speed": "speed",
        "color": "color",
        "shape": "shape",
    }
    df = raw.rename(columns={v: k for k, v in column_map.items()}).copy()
    for column in ("color", "shape"):
        df[column] = df[column].astype("string").str.strip().str.title().replace("", pd.NA).fillna("Unknown")
    for column in ("type_1", "type_2"):
        s = df[column].astype("string").str.strip()
        s = s.mask(s.str.lower().isin({"", "none", "null", "nan", "n/a", "na", "-", "unknown"}))
        df[column] = s.str.title()
    df = df[df["type_1"].isin(TYPES)].copy()
    df.loc[~df["type_2"].isin(TYPES), "type_2"] = pd.NA
    df.loc[df["type_2"] == df["type_1"], "type_2"] = pd.NA
    for column in STATS:
        df[column] = pd.to_numeric(df[column], errors="coerce")
    df = df.dropna(subset=STATS).copy()
    df[STATS] = df[STATS].round().astype(int)
    df = df.drop_duplicates().copy()
    df = df.reset_index(drop=True)
    return df


def split_data(df):
    splitter = StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=42)
    train_pos, _ = next(splitter.split(df, df["type_1"].astype(str), groups=df["pokedex"]))
    return df.iloc[train_pos].copy()


def build_features(df, means, stds, color_levels, shape_levels):
    stats = df[STATS].astype(float)
    den = stats.clip(lower=1)
    total = stats.sum(axis=1).clip(lower=1)
    features = pd.DataFrame(index=df.index)
    for column in STATS:
        features[f"z_{column}"] = (stats[column] - means[column]) / stds[column]
    for column in STATS:
        features[f"{column}_ratio"] = stats[column] / total
    for first, second in PAIRS:
        features[f"{first}_to_{second}"] = stats[first] / den[second]
    for level in color_levels:
        features[f"color={level}"] = df["color"].fillna("Unknown").astype(str).eq(level).astype(float)
    for level in shape_levels:
        canonical_level = re.sub(r"[^a-z0-9]", "", level.lower())
        canonical_values = df["shape"].fillna("Unknown").astype(str).str.lower().str.replace(r"[^a-z0-9]", "", regex=True)
        features[f"shape={level}"] = canonical_values.eq(canonical_level).astype(float)
    return features


def train_extra_trees(X, y, sampler=None):
    if sampler is not None:
        X, y = sampler.fit_resample(X, y)
    model = ExtraTreesClassifier(
        n_estimators=300,
        max_depth=None,
        min_samples_leaf=1,
        max_features="sqrt",
        n_jobs=-1,
        random_state=42,
        class_weight=None,
    )
    model.fit(X, y)
    return model


def main():
    df = load_training_data()
    train = split_data(df)
    means = train[STATS].astype(float).mean()
    stds = train[STATS].astype(float).std(ddof=0).replace(0, 1)
    color_levels = sorted(train["color"].astype(str).unique())
    shape_levels = sorted(train["shape"].astype(str).unique())
    X = build_features(train, means, stds, color_levels, shape_levels)

    primary_model = train_extra_trees(X, train["type_1"].astype(str))

    dual_mask = train["type_2"].notna()
    X_dual = X.loc[dual_mask]
    try:
        adasyn = ADASYN(random_state=42, n_neighbors=5)
        secondary_model = train_extra_trees(X_dual, train.loc[dual_mask, "type_2"].astype(str), adasyn)
    except ValueError:
        secondary_model = train_extra_trees(X_dual, train.loc[dual_mask, "type_2"].astype(str))

    presence_y = np.where(train["type_2"].notna(), "Has Type 2", "None")
    presence_model = train_extra_trees(
        X,
        presence_y,
        SMOTETomek(smote=SMOTE(k_neighbors=1, random_state=42), random_state=42),
    )

    single_mask = train["type_2"].isna()
    single_model = train_extra_trees(
        X.loc[single_mask],
        train.loc[single_mask, "type_1"].astype(str),
        SMOTETomek(smote=SMOTE(k_neighbors=1, random_state=42), random_state=42),
    )

    os.makedirs(MODEL_DIR, exist_ok=True)
    joblib.dump(primary_model, os.path.join(MODEL_DIR, "model1_primary.joblib"))
    joblib.dump(secondary_model, os.path.join(MODEL_DIR, "model2_secondary.joblib"))
    joblib.dump(presence_model, os.path.join(MODEL_DIR, "model4_presence.joblib"))
    joblib.dump(single_model, os.path.join(MODEL_DIR, "model4_single.joblib"))
    metadata = {
        "types": TYPES,
        "stats": STATS,
        "means": means.to_dict(),
        "stds": stds.to_dict(),
        "color_levels": color_levels,
        "shape_levels": shape_levels,
        "training_rows": len(train),
    }
    with open(os.path.join(MODEL_DIR, "metadata.json"), "w", encoding="utf-8") as file:
        json.dump(metadata, file, indent=2)
    print(json.dumps(metadata, indent=2))


if __name__ == "__main__":
    main()
