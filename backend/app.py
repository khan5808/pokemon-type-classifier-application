import json
import os

import joblib
import pandas as pd
from flask import Flask, jsonify, request
from flask_cors import CORS

from train_models import STATS, build_features


BASE_DIR = os.path.dirname(__file__)
MODEL_DIR = os.path.join(BASE_DIR, "models")
with open(os.path.join(MODEL_DIR, "metadata.json"), "r", encoding="utf-8") as file:
    metadata = json.load(file)

primary_model = joblib.load(os.path.join(MODEL_DIR, "model1_primary.joblib"))
secondary_model = joblib.load(os.path.join(MODEL_DIR, "model2_secondary.joblib"))
presence_model = joblib.load(os.path.join(MODEL_DIR, "model4_presence.joblib"))
single_model = joblib.load(os.path.join(MODEL_DIR, "model4_single.joblib"))

app = Flask(__name__)
CORS(app)


def probabilities(model, classes, row):
    probabilities = model.predict_proba(row)[0]
    model_classes = list(model.classes_)
    by_type = {name: 0.0 for name in classes}
    for name, probability in zip(model_classes, probabilities):
        by_type[name] = float(probability)
    return sorted(
        [{"type": name, "probability": probability * 100} for name, probability in by_type.items()],
        key=lambda item: (-item["probability"], item["type"]),
    )


@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "trainingRows": metadata["training_rows"]})


@app.post("/api/predict")
def predict():
    payload = request.get_json(silent=True) or {}
    stats = payload.get("stats")
    if not isinstance(stats, list) or len(stats) != len(STATS):
        return jsonify({"error": f"stats must contain {len(STATS)} values"}), 400

    try:
        numeric_stats = [float(value) for value in stats]
        if any(value < 1 or value > 255 for value in numeric_stats):
            raise ValueError
    except (TypeError, ValueError):
        return jsonify({"error": "Stats must be numbers from 1 to 255"}), 400

    shape = str(payload.get("shape", "Unknown"))
    color = str(payload.get("color", "Unknown"))
    frame = pd.DataFrame([{
        "hp": numeric_stats[0],
        "attack": numeric_stats[1],
        "defense": numeric_stats[2],
        "sp_attack": numeric_stats[3],
        "sp_defense": numeric_stats[4],
        "speed": numeric_stats[5],
        "shape": shape,
        "color": color,
    }])
    row = build_features(
        frame,
        pd.Series(metadata["means"]),
        pd.Series(metadata["stds"]),
        metadata["color_levels"],
        metadata["shape_levels"],
    )
    row = row.reindex(columns=primary_model.feature_names_in_)

    presence = probabilities(presence_model, ["Has Type 2", "None"], row)
    has_type_2 = presence[0]["type"] == "Has Type 2"
    presence_confidence = presence[0]["probability"]

    if has_type_2:
        primary = probabilities(primary_model, metadata["types"], row)
        secondary = probabilities(secondary_model, metadata["types"], row)
        types = [primary[0]["type"], secondary[0]["type"]]
        confidence = primary[0]["probability"]
    else:
        primary = probabilities(single_model, metadata["types"], row)
        secondary = []
        types = [primary[0]["type"]]
        confidence = primary[0]["probability"]

    return jsonify({
        "types": types,
        "confidence": confidence,
        "hasType2": has_type_2,
        "presenceConfidence": presence_confidence,
        "primaryProbabilities": primary,
        "secondaryProbabilities": secondary,
    })


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
