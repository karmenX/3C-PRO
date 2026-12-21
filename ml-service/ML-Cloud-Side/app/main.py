import os, random, threading
from typing import Optional
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field, ConfigDict

API_KEY = os.environ["API_KEY"]
app = FastAPI()

# Number of /predict requests served since the service started.
_request_count = 0
_lock = threading.Lock()

# Active model info; set by the VM's own model selection once real models exist.
# version_id 0 = mock (real model versions start from 1).
ACTIVE_MODEL = {"version_id": 0, "name": "MOCK ML"}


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
    # MOCK: no model is loaded yet, the prediction is a random number.
    requested = req.ml_model.version_id if req.ml_model else None
    # MOCK: only the mock model exists, so every request is served by it,
    # whether or not a version_id was sent.
    prediction = random.randint(1, 10)
    output = f"MOCK ML: PREDICTION: {prediction}, FUNC NO: {func_no}"
    print(output, f"requested_version={requested}", req.features.model_dump(by_alias=True), flush=True)
    return {
        "prediction": prediction,
        "func_no": func_no,
        "mock": True,
        "model": ACTIVE_MODEL["name"],
        "version_id": ACTIVE_MODEL["version_id"],
        "output": output,
    }
