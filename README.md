# Devitution

Devitution is a React, TypeScript, and Vite application. Firebase Authentication is used for sign-in, Firestore is the persistent database, and Cloudinary stores uploaded files. Browser state is used only for temporary UI state; it is not the source of truth for application records.

## Local development

1. Install Node.js 20 or later and npm.
2. Install dependencies with `npm install`.
3. Configure the Firebase project and Cloudinary upload details below.
4. Start the website with `npm run dev`. Vite prints the local URL in the terminal.

## Firebase setup

1. In Firebase project `devitution-c111a`, enable Email/Password Authentication and create the Firestore database.
2. Create and verify the permanent administrator account in Firebase Authentication. The app creates its root administrator profile after that verified account signs in; passwords are never saved in Firestore.
3. Configure Firebase App Check with reCAPTCHA v3. Add its site key as `VITE_FIREBASE_APPCHECK_SITE_KEY` before starting/building the web app. Public registration and account-management Functions enforce App Check. Administrator student provisioning instead requires a verified Firebase account and administrator authorization in the Function.
4. Deploy the Firestore rules and Cloud Functions from the project root:

   ```sh
   firebase deploy --only firestore:rules
   cd functions
   npm install
   npm run build
   cd ..
   firebase deploy --only functions
   ```

   Select the correct Firebase project with the Firebase CLI before deployment. Cloud Functions deployment may require a billing-enabled Firebase plan.
5. To use a different Firebase project, provide its web-app values through `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, and `VITE_FIREBASE_APP_ID`.

The authenticated app has administrator and student roles. Administrators manage admissions and academic records; students access their own learning portal. Create, update, and delete operations report errors instead of claiming success when Firebase rejects a write. Student account provisioning uses Firebase Authentication and callable Functions. Student Management requires an email to create and link a Firebase login. Its subject choices are available from the selected class and board even when the Firestore `subjects` collection is empty; higher-secondary combinations and electives should be confirmed with the student's school. Historical teacher profiles remain read-only and available to administrators in database backups; existing teacher records and accounts are not automatically deleted.

## Cloudinary uploads

Create an unsigned upload preset in Cloudinary and configure `VITE_CLOUDINARY_CLOUD_NAME` and `VITE_CLOUDINARY_UPLOAD_PRESET` in the deployment environment. Restrict the preset to the expected file types, sizes, and upload folders. Never put a Cloudinary API secret in frontend environment variables. Uploads fail visibly if Cloudinary is missing or rejects a file; successful Cloudinary URLs and file metadata are recorded in Firestore.

Administrators and students can update their profile details from **My Profile**. Profile photos upload to Cloudinary and their URLs are saved in Firestore. Student self-edits are limited to personal details; student IDs, classes, and subjects remain administrator-managed. Tuition batch is no longer collected in Student Management; the existing data field remains for compatibility with attendance and reporting records. Email changes require verification through Firebase Authentication. Deploy the updated Firestore rules and Cloud Functions to enforce these role restrictions in production.

## Validation

Run the frontend production build with `npm run build` and the Functions TypeScript build with `npm --prefix functions run build`. A successful local build does not verify the remote Firebase rules, Functions, App Check, Cloudinary account, or persisted records; validate those against the configured Firebase project before production use.

On the first administrator sign-in, legacy Centre Settings and Cloudinary configuration from the previous browser-local version are copied to Firestore without replacing values already stored there. Those legacy settings are removed from browser storage only after the Firestore write succeeds. Other legacy application records are not automatically imported; review and migrate them before clearing old browser data.
