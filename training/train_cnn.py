import tensorflow as tf
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.applications import MobileNetV2
from tensorflow.keras.layers import GlobalAveragePooling2D, Dense, Dropout
from tensorflow.keras.models import Model
import json
import os

# =========================
# CONFIG
# =========================
DATASET_DIR = "../datasets/plantvillage/raw/color"
IMG_SIZE = (224, 224)
BATCH_SIZE = 32
EPOCHS = 10
MODEL_DIR = "./output/plant_disease_cnn"

os.makedirs("output", exist_ok=True)

# =========================
# DATA GENERATOR
# =========================
datagen = ImageDataGenerator(
    rescale=1.0 / 255,
    validation_split=0.2,
    rotation_range=20,
    zoom_range=0.2,
    width_shift_range=0.1,
    height_shift_range=0.1,
    horizontal_flip=True,
)

train_data = datagen.flow_from_directory(
    DATASET_DIR,
    target_size=IMG_SIZE,
    batch_size=BATCH_SIZE,
    class_mode="categorical",
    subset="training",
)

val_data = datagen.flow_from_directory(
    DATASET_DIR,
    target_size=IMG_SIZE,
    batch_size=BATCH_SIZE,
    class_mode="categorical",
    subset="validation",
)

NUM_CLASSES = train_data.num_classes
print("Classes:", NUM_CLASSES)

# =========================
# SAVE CLASS MAP (IMPORTANT)
# =========================
class_map = {v: k for k, v in train_data.class_indices.items()}
with open("output/class_map.json", "w") as f:
    json.dump(class_map, f, indent=2)

# =========================
# MODEL
# =========================
base_model = MobileNetV2(
    input_shape=(224, 224, 3),
    include_top=False,
    weights="imagenet",
)

base_model.trainable = False

x = base_model.output
x = GlobalAveragePooling2D()(x)
x = Dense(256, activation="relu")(x)
x = Dropout(0.4)(x)
output = Dense(NUM_CLASSES, activation="softmax")(x)

model = Model(inputs=base_model.input, outputs=output)

# =========================
# COMPILE
# =========================
model.compile(
    optimizer="adam",
    loss="categorical_crossentropy",
    metrics=["accuracy"],
)

model.summary()

# =========================
# TRAIN
# =========================
history = model.fit(
    train_data,
    validation_data=val_data,
    epochs=EPOCHS,
)

# =========================
# SAVE MODEL
# =========================
model.save(MODEL_DIR)

print("✅ Training selesai. Model disimpan di:", MODEL_DIR)
