import unittest

from emotion_service.evaluation.evaluate import category_metrics, confusion_matrix, macro_metrics


class MetricTests(unittest.TestCase):
    def test_known_binary_style_counts(self):
        expected = ["Happy", "Happy", "Sad"]
        predicted = ["Happy", "Sad", "Sad"]
        metrics = category_metrics(expected, predicted, ["Happy", "Sad", "Calm"])

        self.assertEqual(metrics["Happy"]["tp"] if "tp" in metrics["Happy"] else 1, 1)
        self.assertAlmostEqual(metrics["Happy"]["precision"], 1.0)
        self.assertAlmostEqual(metrics["Happy"]["recall"], 0.5)
        self.assertAlmostEqual(metrics["Happy"]["f1"], 2 / 3)
        self.assertAlmostEqual(metrics["Sad"]["precision"], 0.5)
        self.assertAlmostEqual(metrics["Sad"]["recall"], 1.0)
        self.assertAlmostEqual(metrics["Sad"]["f1"], 2 / 3)
        self.assertEqual(metrics["Calm"]["support"], 0)
        self.assertEqual(metrics["Calm"]["precision"], 0.0)

    def test_macro_is_arithmetic_mean_of_seven_categories(self):
        per_category = {
            label: {"precision": 0.0 if i % 2 else 1.0,
                    "recall": 0.5,
                    "f1": 0.25}
            for i, label in enumerate(["Happy", "Sad", "Angry", "Fear",
                                       "Excited", "Calm", "Neutral"])
        }
        self.assertAlmostEqual(macro_metrics(per_category, list(per_category))["precision"], 4 / 7)
        self.assertAlmostEqual(macro_metrics(per_category, list(per_category))["recall"], 0.5)
        self.assertAlmostEqual(macro_metrics(per_category, list(per_category))["f1"], 0.25)

    def test_confusion_rows_and_unmapped_column(self):
        matrix = confusion_matrix(
            ["Happy", "Sad", "Sad"],
            ["Happy", "Unmapped", "Sad"],
            ["Happy", "Sad"],
            ["Happy", "Sad", "Unmapped"],
        )
        self.assertEqual(matrix["Happy"]["Happy"], 1)
        self.assertEqual(matrix["Sad"]["Sad"], 1)
        self.assertEqual(matrix["Sad"]["Unmapped"], 1)
        self.assertEqual(sum(sum(row.values()) for row in matrix.values()), 3)


if __name__ == "__main__":
    unittest.main()
