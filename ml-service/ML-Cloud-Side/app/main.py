import math, os, threading
from typing import Optional

import joblib
import pandas as pd
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field, ConfigDict

from pathlib import Path

# Model file written by app/models/SVR.py (run it first: venv/bin/python app/models/SVR.py).
STORAGE_DIR = Path(__file__).resolve().parent.parent / "storage"

# Training columns in training order (SVR.py drops Question No, Result, Function_ID, Mystery).
FEATURE_COLUMNS = ["LOC", "Nesting level", "If", "Else", "For", "While", "Switch",
                   "And/or", "Ternary", "Break", "Pointer", "Recursive", "No of parameters"]

API_KEY = os.environ["API_KEY"]
app = FastAPI()

# Number of /predict requests served since the service started.
_request_count = 0
_lock = threading.Lock()

# Active model, loaded once at startup.
ACTIVE_MODEL = {
    "version_id": 1,
    "name": "SVR",
    "model": joblib.load(STORAGE_DIR / "svr_v1.joblib"),
}

# Request field name -> training column name
FEATURE_MAP = {
    "LOC": "LOC", "nesting_level": "Nesting level", "if": "If", "else": "Else",
    "for": "For", "while": "While", "switch": "Switch", "and_or": "And/or",
    "ternary": "Ternary", "break": "Break", "pointer": "Pointer",
    "recursive": "Recursive", "no_of_parameters": "No of parameters",
}


class Features(BaseModel):
    # Only extracted numeric features are accepted; any other field (e.g. raw code) is rejected.
    model_config = ConfigDict(populate_by_name=True, extra="forbid")
    LOC: int = Field(ge=0)
    nesting_level: int = Field(ge=0)
    if_: int = Field(alias="if", ge=0)
    else_: int = Field(alias="else", ge=0)
    for_: int = Field(alias="for", ge=0)
    while_: int = Field(alias="while", ge=0)
    switch: int = Field(ge=0)
    and_or: int = Field(ge=0)
    ternary: int = Field(ge=0)
    break_: int = Field(alias="break", ge=0)
    pointer: int = Field(ge=0)
    recursive: int = Field(ge=0, le=1)
    no_of_parameters: int = Field(ge=0)


class ModelRef(BaseModel):
    model_config = ConfigDict(extra="forbid")
    version_id: int = Field(ge=0)


class PredictRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    features: Features
    ml_model: Optional[ModelRef] = None


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/predict")
def predict(req: PredictRequest, x_api_key: str = Header(None)):
    if x_api_key != API_KEY:
        raise HTTPException(status_code=401, detail="Invalid API KEY")
    global _request_count
    with _lock:
        _request_count += 1
        func_no = _request_count
    # Only one model exists, so every request is answered by it, whatever version_id was sent.
    requested = req.ml_model.version_id if req.ml_model else None
    features = req.features.model_dump(by_alias=True)
    row = pd.DataFrame([{FEATURE_MAP[k]: v for k, v in features.items()}])[FEATURE_COLUMNS]
    raw = float(ACTIVE_MODEL["model"].predict(row)[0])
    # Round half up and keep within 1-10: the extension expects an integer score.
    prediction = max(1, min(10, math.floor(raw + 0.5)))
    output = f"{ACTIVE_MODEL['name']}: PREDICTION: {prediction}, FUNC NO: {func_no}"
    print(output, f"raw={raw:.3f}", f"requested_version={requested}", features, flush=True)
    return {
        "prediction": prediction,
        "func_no": func_no,
        "mock": False,
        "model": ACTIVE_MODEL["name"],
        "version_id": ACTIVE_MODEL["version_id"],
        "output": output,
    }
