---
title: "{{ replace .File.ContentBaseName "-" " " | title }}"
# Start and end are in club-local (Central) time: YYYY-MM-DDTHH:MM
start: ""
end: ""
location: ""
address: ""
# To repeat every week, uncomment these. `start` is the first date; use `interval: 2` for every other week.
# repeat: "weekly"  (or "monthly" to repeat on the same weekday-of-the-month as `start`)
# until: "2027-12-28"
# skip: ["2027-07-06"]
# Meeting, Activity, Class, or Other
category: "Activity"
# Leave blank, or "cancelled"
status: ""
# Optional highlighted line at the top of the event, e.g. "Moved to Thursday."
note: ""
---

Write the details here. Everything below the dashes shows in the event pop-up and on the event page.
