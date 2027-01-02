app_name = "homework_furniture"
app_title = "Homework Furniture"
app_publisher = "Homework ERP project"
app_description = "Furniture order tracking on top of ERPNext"
app_license = "unlicensed"
required_apps = ["erpnext", "india_compliance"]

after_install = "homework_furniture.install.after_install"
after_migrate = "homework_furniture.install.after_install"

doc_events = {
    "Work Order": {"validate": "homework_furniture.spec.copy_spec_to_work_order"},
}

# Accepts the phone app's own login key, for the phone app's own addresses only.
auth_hooks = ["homework_furniture.mobile.auth.validate_phone"]

add_to_apps_screen = [
    {
        "name": app_name,
        "logo": "/assets/homework_furniture/images/logo.svg",
        "title": app_title,
        "route": "/desk/query-report/Late%20Order%20Board",
    }
]
