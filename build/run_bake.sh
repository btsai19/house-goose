cd "$(dirname "$0")"; PY=${PYTHON:-python3}
for s in floor shell props; do $PY bake_a.py $s 4 2>&1 | grep -vE 'cycles|^$|Info'; done
