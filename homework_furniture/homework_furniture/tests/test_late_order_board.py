import unittest

import frappe

from homework_furniture.homework_furniture.report.late_order_board.late_order_board import get_stage, get_status


def work_order(qty, produced, *completed):
    names = ("Cutting", "Joinery", "Polishing")
    return frappe._dict(
        name=f"WO-{qty}-{produced}", qty=qty, produced_qty=produced,
        operations=[frappe._dict(operation=n, completed_qty=c) for n, c in zip(names, completed)],
    )


class TestLateOrderBoard(unittest.TestCase):
    def test_no_work_order(self):
        self.assertEqual(get_stage([], 1), ("Not planned", 0, None))

    def test_stage_is_first_unfinished_operation(self):
        stage, percent, _ = get_stage([work_order(4, 0, 4, 2, 0)], 4)
        self.assertEqual((stage, percent), ("Joinery", 50))

    def test_finished_operations_still_need_stock_entry(self):
        stage, percent, _ = get_stage([work_order(1, 0, 1, 1, 1)], 1)
        self.assertEqual((stage, percent), ("Finish into stock", 95))

    def test_produced(self):
        self.assertEqual(get_stage([work_order(1, 1, 1, 1, 1)], 1)[:2], ("Ready to deliver", 100))

    def test_partly_planned_order_is_not_ready(self):
        # One piece made, but five are still owed to the customer.
        stage, percent, _ = get_stage([work_order(1, 1, 1, 1, 1)], 5)
        self.assertNotEqual(stage, "Ready to deliver")
        self.assertLess(percent, 100)

    def test_status(self):
        self.assertEqual(get_status(-1, 100), "Late")
        self.assertEqual(get_status(0, 50), "At Risk")
        self.assertEqual(get_status(3, 100), "Ready")
        self.assertEqual(get_status(20, 0), "On Track")
