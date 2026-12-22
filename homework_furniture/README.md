# Homework Furniture

A small custom app on top of ERPNext 16 and India Compliance 16.

It adds:
- **Specification on every order line:** wood, polish, fabric, size and special instructions. ERPNext carries it from quotation to order, delivery note and invoice.
- **Specification on work orders and job cards,** so the workshop sees what the customer chose.
- **Late Order Board:** every undelivered item with its promised date, factory stage and the balance to collect.
- **Specification Sheet:** a print format for the customer to sign.

ERPNext's own code is not changed.

## Install

Needs a Frappe 16 bench: Python 3.14, Node 24, MariaDB and Redis. Bench must not run as root.

    bench get-app --branch version-16 https://github.com/frappe/erpnext
    bench get-app --branch version-16 https://github.com/resilient-tech/india-compliance

This app is a folder inside a larger repository, so copy it in by hand:

    cp -r <this repo>/homework_furniture apps/
    env/bin/pip install -e apps/homework_furniture
    echo homework_furniture >> sites/apps.txt      # must start on its own line
    bench build --app homework_furniture

Create a site and load the demo:

    bench new-site demo.localhost --install-app erpnext --install-app india_compliance --install-app homework_furniture
    bench --site demo.localhost execute homework_furniture.demo.run
    bench start

Load the demo only on a new, empty site. It stops if a company already exists. Dates are set relative to the day you load it, so reload on a fresh site before a meeting.

## Tests

    bench --site demo.localhost set-config allow_tests true
    bench --site demo.localhost run-tests --lightmode --module homework_furniture.tests.test_late_order_board

## Known limits
- The fabric and polish on an order are text. They do not yet change which material is taken from stock.
- The board follows work orders. An item sold straight from stock shows as "Not planned" until it is delivered.
- "At Risk" simply means due within 7 days and not finished.
