This folder contains the code that runs on the cloud VM.
The copy in this repository is only a backup.

## Folder Structure

ML-Cloud-Side/
├── app/
│   ├── main.py            # FastAPI endpoints: /health, /users, /predict, /feedback, /models, /admin/retrain
│   ├── controller.py      # MainController: compares models, activates the best one, predicts, retrains
│   ├── dataset.py         # builds the training set from the survey CSV and user feedback
│   ├── storage.py         # DataRepository: SQLite persistence (users, feedback, model versions)
│   ├── config.py          # settings read from environment variables
│   └── models/
│       ├── base.py        # shared train/evaluate logic (GridSearchCV + GroupKFold)
│       ├── svr.py
│       ├── decision_tree.py
│       ├── random_forest.py
│       └── __init__.py    # REGISTRY: list of candidate models
├── data/                  # survey-param.csv (copied to the VM manually, not tracked by Git)
├── storage/               # SQLite database and trained .joblib models (created on the VM, not tracked by Git)
├── tests/
│   └── smoke_test.py      # end-to-end test with synthetic data
├── deploy/
│   └── 3cpro-ml.service   # systemd unit file for the VM
├── train_initial.py       # trains the first model
├── requirements.txt
├── .env.example           # settings template (API_KEY, RETRAIN_FACTOR, N_JOBS)
├── .gitignore
└── README.md
