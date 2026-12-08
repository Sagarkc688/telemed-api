# Telemedicine - Angular front end

The front end for my Telemedicine API (COM661 CW1). Patients find a doctor and book video or phone
appointments, doctors manage their appointments, notes and prescriptions, and admins manage doctors and
see analytics. Every page gets its data from the Flask API on `http://localhost:5001/api/v1.0`.

## Running it

The API and MongoDB must be running first (see the README in the main folder). Then, in this folder:

```
npm install
ng serve
```

and open http://localhost:4200.

| Command | What it does |
|---|---|
| `ng serve` | Runs the app at http://localhost:4200 |
| `ng test --watch=false` | Runs the unit tests once |
| `npm run docs` | Rebuilds this documentation |
| `npm run compodoc` | Rebuilds the documentation and opens it at http://127.0.0.1:8080 |

## Pages

| Page | Who | What it does |
|---|---|---|
| `/` | Everyone | Home page. Doctors see their dashboard here instead |
| `/doctors` | Everyone | Find a doctor: search by name, specialty, town or near me, and sort |
| `/doctors/:id` | Everyone | Doctor profile with a map of the clinic |
| `/doctors/:id/book` | Logged in | Book an appointment, with your history with that doctor |
| `/appointments` | Logged in | Your appointments, with filters and paging. Symptoms, notes, prescriptions and feedback are added here |
| `/my-availability` | Doctors | Working days and whether you take new patients |
| `/admin` | Admins | Analytics dashboard |
| `/admin/doctors` | Admins | Add, edit and delete doctors (AG Grid) |
| `/login`, `/register` | Everyone | Log in, or create a patient account |
| `/info` | Everyone | Privacy, terms, accessibility and contact |
| `/test` | Everyone | Web service test report: runs every API call and shows PASS or FAIL |

## How the code is organised

- `services` - `TelemedApi` (every call to the API), `Auth` (login, sign up, logout and the token),
  `DoctorData` (doctor photos and text) and `Accessibility` (the Accessibility menu settings)
- `interceptors` - adds the login token (`x-access-token`) to every request to the API
- `guards` - stop users opening pages their role cannot use
- `components` - one folder per page or part of a page (`.ts`, `.html` and `.css`)
- `directives` - `appCountUp` and `appReveal` for the small animations
- `shared` - booking helpers (time slots, working dates, the future date validator)

## Demo logins

| Role | Username | Password |
|---|---|---|
| Patient | sarah | patient123 |
| Doctor | drwilson | doctor123 |
| Admin | admin | admin123 |
