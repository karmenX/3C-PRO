import numpy as np
import pandas as pd
from sklearn.model_selection import GroupKFold, GroupShuffleSplit, GridSearchCV
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVR
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.metrics import accuracy_score


df = pd.read_csv("data/survey-param.csv", sep=";", decimal=",")
df.insert(1, "Function_ID", pd.to_numeric(df["Question No"].astype(str).str.replace(r"-m$", "", regex=True)))

print(df.sort_values(by=["Function_ID"]).reset_index(drop=True))

groups = df["Function_ID"]
print(groups)

X = df.drop(columns=["Question No", "Result", "Function_ID","Mystery"])
y = df["Result"]

splitter = GroupShuffleSplit(
    n_splits=1,
    test_size=0.2,
    random_state=42
)

train_index, test_index = next(splitter.split(X, y, groups))

X_train = X.iloc[train_index]
X_test = X.iloc[test_index]

y_train = y.iloc[train_index]
y_test = y.iloc[test_index]

groups_train = groups.iloc[train_index]

pipeline = Pipeline([
    ("scaler", StandardScaler()),
    ("regressor", SVR(kernel="rbf"))
])

# Hyperparameter tuning
param_grid = {
    "regressor__C": [0.1, 1, 10, 100],
    "regressor__epsilon": [0.1, 0.2, 0.5, 1],
    "regressor__gamma": ["scale", 0.01, 0.1, 1]
}

cross_validation = GroupKFold(n_splits=5)

grid_search = GridSearchCV(
    pipeline,
    param_grid,
    cv=cross_validation,
    n_jobs=-1,
    scoring="neg_mean_absolute_error",
)

grid_search.fit(
    X_train,
    y_train,
    groups=groups_train
)

# Evaluate
best_model = grid_search.best_estimator_
y_pred = best_model.predict(X_test)

print("Best parameters:", grid_search.best_params_)
print("Best cross-validation score:", -grid_search.best_score_)
print("MAE:", mean_absolute_error(y_test, y_pred))
print("MSE:", mean_squared_error(y_test, y_pred))
print("R2 Score:", r2_score(y_test, y_pred))


results = pd.DataFrame({
    "Actual": y_test.values,
    "Predicted": y_pred
})

print(results)

import joblib
joblib.dump(best_model, "storage/svr_v1.joblib")
print("Saved storage/svr_v1.joblib")
