frappe.query_reports["Late Order Board"] = {
	filters: [
		{
			fieldname: "company",
			label: __("Company"),
			fieldtype: "Link",
			options: "Company",
			default: frappe.defaults.get_user_default("Company"),
		},
		{ fieldname: "customer", label: __("Customer"), fieldtype: "Link", options: "Customer" },
		{
			fieldname: "status",
			label: __("Status"),
			fieldtype: "Select",
			options: ["", "Late", "At Risk", "Ready", "On Track"],
		},
	],
	formatter(value, row, column, data, default_formatter) {
		value = default_formatter(value, row, column, data);
		if (column.fieldname === "status" && data) {
			const colour = { Late: "red", "At Risk": "orange", Ready: "blue", "On Track": "green" }[data.status];
			return `<span class="indicator-pill ${colour}">${value}</span>`;
		}
		return value;
	},
};
