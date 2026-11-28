# Emotion Evaluation Report

## Dataset status

The annotations are provisional. No independent human reviewer has confirmed
the ground-truth labels.

## Macro averaging

Accuracy is correct predictions divided by all samples. Per-category precision,
recall, and F1 use that category's ground-truth support. Macro precision,
recall, and F1 are the arithmetic means of the seven VOXNOVA categories:
Happy, Sad, Angry, Fear, Excited, Calm, and Neutral. Unmapped predictions are
not included as an eighth macro category.

## Summary

| Language | Samples | Accuracy | Macro precision | Macro recall | Macro F1 |
|---|---:|---:|---:|---:|---:|
| English | 35 | 0.457143 | 0.597118 | 0.457143 | 0.452948 |
| Hindi | 35 | 0.457143 | 0.609023 | 0.457143 | 0.445578 |
| Telugu | 35 | 0.285714 | 0.403061 | 0.285714 | 0.251657 |

## Per-category metrics

| Language | Category | Precision | Recall | F1 | Support |
|---|---|---:|---:|---:|---:|
| English | Happy | 1.000000 | 0.400000 | 0.571429 | 5 |
| English | Sad | 0.750000 | 0.600000 | 0.666667 | 5 |
| English | Angry | 1.000000 | 0.400000 | 0.571429 | 5 |
| English | Fear | 0.500000 | 0.400000 | 0.444444 | 5 |
| English | Excited | 0.666667 | 0.400000 | 0.500000 | 5 |
| English | Calm | 0.000000 | 0.000000 | 0.000000 | 5 |
| English | Neutral | 0.263158 | 1.000000 | 0.416667 | 5 |
| Hindi | Happy | 1.000000 | 0.600000 | 0.750000 | 5 |
| Hindi | Sad | 0.750000 | 0.600000 | 0.666667 | 5 |
| Hindi | Angry | 0.750000 | 0.600000 | 0.666667 | 5 |
| Hindi | Fear | 1.000000 | 0.200000 | 0.333333 | 5 |
| Hindi | Excited | 0.500000 | 0.200000 | 0.285714 | 5 |
| Hindi | Calm | 0.000000 | 0.000000 | 0.000000 | 5 |
| Hindi | Neutral | 0.263158 | 1.000000 | 0.416667 | 5 |
| Telugu | Happy | 1.000000 | 0.200000 | 0.333333 | 5 |
| Telugu | Sad | 0.250000 | 0.200000 | 0.222222 | 5 |
| Telugu | Angry | 0.333333 | 0.200000 | 0.250000 | 5 |
| Telugu | Fear | 1.000000 | 0.400000 | 0.571429 | 5 |
| Telugu | Excited | 0.000000 | 0.000000 | 0.000000 | 5 |
| Telugu | Calm | 0.000000 | 0.000000 | 0.000000 | 5 |
| Telugu | Neutral | 0.238095 | 1.000000 | 0.384615 | 5 |

## Unsupported predictions

Calm is not predicted because no supplied 28-label source maps
defensibly to Calm. Unmapped positive source labels are counted separately
and do not enter the confusion matrix as an actual ground-truth category.

Full confusion matrices, per-example records, and unmapped label counts
are in `metrics.json`.
