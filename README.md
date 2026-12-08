# Telemedicine - full stack platform

COM661 Full Stack Strategic Development, Sagar KC.

Online GP and specialist appointments for Northern Ireland. Patients find a doctor, book video or
phone appointments and add symptoms; doctors write notes and prescriptions; admins manage doctors and
see analytics.

- **BackEnd** - Flask + MongoDB REST API (CW1, with the changes listed in the Endpoints PDF)
- **FrontEnd** - Angular 20 front end (CW2)

## What you need

- Python 3 and MongoDB (running on `localhost:27017`)
- Node.js and the Angular CLI (`npm install -g @angular/cli`)

## 1. Database

From the `BackEnd/DummyData` folder:

```
mongoimport --db TelemedDB --collection doctors --file doctors.json --jsonArray
mongoimport --db TelemedDB --collection consultations --file consultations.json --jsonArray
```

The "near me" search needs a location index. In `mongosh`:

```
use TelemedDB
db.doctors.createIndex({ "clinic.location": "2dsphere" })
```

## 2. Back end (API on port 5001)

From the `BackEnd` folder:

```
pip install -r requirements.txt
python create_users.py
python app.py
```

`create_users.py` adds one user for each role (passwords are stored hashed with bcrypt).

## 3. Front end (http://localhost:4200)

From the `FrontEnd` folder:

```
npm install
ng serve
```

`node_modules` is not included - `npm install` rebuilds it from `package.json`.

## Demo logins

| Role    | Username | Password   |
|---------|----------|------------|
| Patient | sarah    | patient123 |
| Doctor  | drwilson | doctor123  |
| Admin   | admin    | admin123   |

New patients can also create an account on the Sign up page.

## Tests and documentation

- Unit tests: `ng test --watch=false` (in `FrontEnd`)
- Web service tests against the running API: open http://localhost:4200/test and click **Run all tests**
- Documentation (Compodoc): open `FrontEnd/documentation/index.html`, or run `npm run compodoc`
