import os, random
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel

API_KEY= os.environ["API_KEY"]
app=FastAPI()

class PredictRequest(BaseModel):
    code: str

@app.get("/health")
def health():
    return {"status":"ok"}

@app.post("/predict")
def predict(req: PredictRequest, x_api_key: str= Header(None)):
    if x_api_key !=API_KEY:
        raise HTTPException(status_code=401, detail="Invalid API KEY")
    return {"complexity":round(random.uniform(1,10),2)}
