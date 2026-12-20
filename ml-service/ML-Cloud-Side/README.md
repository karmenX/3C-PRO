This folder contains the code that runs on the cloud VM.
On the VM this folder is named ~/ML-Model-Manager.
The copy in this repository is only a backup.

## VM Access Guide
### 1. Generate your SSH key (once, on your own computer)

**Windows (PowerShell) / macOS / Linux:**
```bash
ssh-keygen -t ed25519 -C "yourname@3cpro"
```
- Press **Enter** to accept the default location (`~/.ssh/id_ed25519`).

This creates two files:
| File             | What it is  | Share it? 
| `id_ed25519`     | Private key | Don't share *TOP SECRET* 
| `id_ed25519.pub` | Public key  | Share with Yağmur  

### 2. Send your public key with Yağmur
Send the content of `id_ed25519.pub` (one line starting with `ssh-ed25519 ...`)

### 3. Yağmur will add the key to the VM
On the VM, append the line to:
```bash
nano ~/.ssh/authorized_keys
```

### 4. Connect
```bash
ssh ubuntu@159.13.55.11
```
Optional — create `~/.ssh/config` on your computer so you can just type `ssh 3cpro`:
Write inside the config file: 
```
Host 3cpro
    HostName 159.13.55.11
    User ubuntu
    IdentityFile ~/.ssh/id_ed25519
    ServerAliveInterval 60
```
### 5. Edit code with VS Code (optional)
1. Install the **Remote - SSH** extension.
2. F1 → Remote-SSH: Connect to Host → 3cpro.
3. File → Open Folder → /home/ubuntu/ML-Model-Manager.

> ⚠️ The VM has only 1 GB RAM. Keep only ONE Remote-SSH window open at a time, and close it when you are done.

### 6. Working on the VM

| Item                   | Location 
| Project folder         | `/home/ubuntu/ML-Model-Manager` 
| API key (never commit) | `/home/ubuntu/ML-Model-Manager/.env` 
| systemd service        | `/etc/systemd/system/mlapi.service` 
| Public endpoint        | `http://<VM_PUBLIC_IP>:8000` 


Common commands:
```bash
sudo systemctl status mlapi      # is the API running?
sudo systemctl restart mlapi     # restart after changing code
journalctl -u mlapi -n 50 --no-pager   # recent logs / errors
journalctl -u mlapi -f           # live logs
```

Activate the Python environment before installing packages:
```bash
cd ~/ML-Model-Manager && source venv/bin/activate
pip install -r requirements.txt
```

Health check (from any computer):
```
http://159.13.55.11:8000/health   →   {"status":"ok"}
```

### 7. Rules
- After editing code on the VM, run `sudo systemctl restart mlapi` and check `sudo systemctl status mlapi`.
- **Copy every change you make on the VM back to this repository.** The VM is the live version; this folder is the backup. If the VM is lost, only what is in the repo can be restored.

### Troubleshooting

**`WARNING: UNPROTECTED PRIVATE KEY FILE!` (Windows)**
SSH refuses keys that other users on your computer can read. Fix it in PowerShell:
```powershell
$k = "$env:USERPROFILE\.ssh\id_ed25519"
icacls $k /inheritance:r
icacls $k /remove "BUILTIN\Users" "Authenticated Users" "Everyone"
icacls $k /grant:r "$($env:USERNAME):R"
```
Or manually: right-click the key → **Properties → Security → Advanced** → **Disable inheritance** → **Remove all inherited permissions** → **Add** → select your user → **Read** → **OK** → **Apply**.


## Planned Folder Structure
ML-Cloud-Side/
├── app/
│   ├── main.py            # FastAPI endpoints: /health, /users, /predict, /feedback, /models, /admin/retrain
│   ├── controller.py      # MainController: compares models, activates the best one, predicts, retrains
│   ├── dataset.py         # builds the training set from the survey CSV and user feedback
│   ├── storage.py         # DataRepository: SQLite persistence (users, feedback, model versions)
│   ├── config.py          # settings read from environment variables
│   └── models/
│       ├── base.py        # shared train/evaluate logic (GridSearchCV + GroupKFold)
│       ├── SVR.py
│       ├── decision_tree.py
│       ├── random_forest.py
│       └── __init__.py    # REGISTRY: list of candidate models
├── data/                  # survey-param.csv (copied to the VM manually, not tracked by Git)
├── storage/               # SQLite database and trained .joblib models (created on the VM, not tracked by Git)
├── tests/
│   └── smoke_test.py      # end-to-end test with synthetic data
├── deploy/
│   └── mlapi.service   # systemd unit file for the VM
├── train_initial.py       # trains the first model
├── requirements.txt
├── .env.example           # settings template (API_KEY, RETRAIN_FACTOR, N_JOBS)
├── .gitignore
└── README.md
