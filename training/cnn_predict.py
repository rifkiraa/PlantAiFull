import tensorflow as tf
import json
import numpy as np
import cv2

MODEL_PATH = "output/plant_disease_cnn"
CLASS_MAP_PATH = "output/class_map.json"

# Load model & class map sekali saja
model = tf.keras.models.load_model(MODEL_PATH)

with open(CLASS_MAP_PATH, "r") as f:
    CLASS_MAP = json.load(f)

def predict_image(image_bytes):
    # Decode image
    npimg = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(npimg, cv2.IMREAD_COLOR)
    img = cv2.resize(img, (224, 224))
    img = img / 255.0

    img = np.expand_dims(img, axis=0)

    preds = model.predict(img)[0]
    idx = int(np.argmax(preds))
    confidence = float(preds[idx])

    label = CLASS_MAP[str(idx)]

    # Parse label: Tomato___Late_blight
    if "___" in label:
        plant, disease = label.split("___")
    else:
        plant = label
        disease = "Healthy"

    return {
        "plant": plant,
        "disease": disease.replace("_", " "),
        "confidence": round(confidence * 100, 2)
    }
