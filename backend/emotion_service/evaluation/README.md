# VOXNOVA Emotion Evaluation

## Annotation format

Each CSV row contains:

- `language`: `English`, `Hindi`, or `Telugu`
- `text`: the natural-language example in its native script
- `expected_label`: the human-assigned VOXNOVA emotion
- `example_type`: `short`, `long`, `ambiguous`, `mixed`, or `everyday`

Ground-truth labels are annotations included in this dataset; they are not
derived from classifier predictions.

## Run

Use the isolated emotion environment:

```bash
/home/pranay_balaji/voxnova-emotion-env/bin/python -m emotion_service.evaluation.evaluate
```

The evaluator loads the current checkpoint once, applies the checkpoint's
`thresholds.json`, maps supported source labels to VOXNOVA labels, and writes
JSON metrics to `metrics.json`.

The checkpoint is not evaluated through Telugu training claims. Its support
for Telugu is limited because Telugu is not listed as a training language.
