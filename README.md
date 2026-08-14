# CrypKey Password Manager - Complete Project Documentation

## 📋 Table of Contents

1. [Project Overview](#project-overview)
2. [Architecture](#architecture)
3. [Licensing Model & Flow](#licensing-model--flow)
4. [Services Documentation](#services-documentation)
5. [Database Models](#database-models)
6. [API Endpoints](#api-endpoints)
7. [Security Features](#security-features)
8. [Deployment Guide](#deployment-guide)
9. [User Flows](#user-flows)

---

## 🎯 Project Overview

**CrypKey** is a secure, device-bound password manager application consisting of two main components:

### Components

1. **React Native Mobile App** (`password-manager/`)
   - Cross-platform (iOS & Android) password management application
   - Built with Expo and React Native
   - Secure local storage with biometric authentication
   - Device-bound licensing system

2. **Next.js Admin Panel** (`admin-mongo/`)
   - Web-based admin dashboard for license management
   - MongoDB backend for license requests and activations
   - Real-time license approval workflow

### Tech Stack

| Component | Technologies |
|-----------|-------------|
| **Mobile App** | React Native, Expo, TypeScript, NativeWind (Tailwind CSS) |
| **Admin Panel** | Next.js 15, TypeScript, Tailwind CSS |
| **Database** | MongoDB with Mongoose ODM |
| **Email Service** | Nodemailer with Gmail SMTP |
| **Authentication** | Expo Local Authentication (Biometric), Custom Master Password |
| **Storage** | AsyncStorage, Expo SecureStore, Expo FileSystem |
| **State Management** | React Hooks (useState, useEffect, custom hooks) |

---

## 🏗️ Architecture

### System Architecture Diagram

```mermaid
graph TB
    subgraph "Mobile App (React Native)"
        A[User Device] --> B[License Check]
        B --> C{Licensed?}
        C -->|No| D[License Request Screen]
        C -->|Yes| E[Auth Screen]
        E --> F[Master Password + Biometric]
        F --> G[Main App]
        G --> H[Categories & Items]
        G --> I[Backup Service]
    end
    
    subgraph "Admin Panel (Next.js)"
        J[Admin Login] --> K[Dashboard]
        K --> L[View Requests]
        L --> M[Approve/Reject]
        M --> N[Generate License Key]
    end
    
    subgraph "Backend (MongoDB)"
        O[(License Requests)]
        P[(Active Licenses)]
    end
    
    D -->|POST /api/request| O
    M -->|POST /api/admin/approve| O
    N --> O
    A -->|POST /api/activate| P
    K -->|GET /api/admin/requests| O
```

### Project Structure

```
password-manager/
├── app/                          # Expo Router pages
│   ├── (tabs)/                   # Main app tabs
│   │   ├── index.tsx            # Home screen (categories)
│   │   └── settings.tsx         # Settings screen
│   ├── license/                  # License flow
│   │   ├── request.tsx          # License request page
│   │   └── activate.tsx         # License activation page
│   └── _layout.tsx              # Root layout with license check
├── components/
│   ├── screens/                  # Screen components
│   │   ├── HomeScreen.tsx       # Categories list
│   │   ├── CategoryDetailScreen.tsx
│   │   ├── ItemDetailScreen.tsx
│   │   ├── SettingsScreen.tsx
│   │   ├── AuthScreen.tsx       # Master password + biometric
│   │   ├── LicenseRequestScreen.tsx
│   │   └── LicenseActivateScreen.tsx
│   ├── modals/                   # Modal components
│   │   ├── AddCategoryModal.tsx
│   │   ├── AddItemModal.tsx
│   │   ├── AddFieldModal.tsx
│   │   └── PasswordGeneratorModal.tsx
│   └── common/                   # Reusable components
├── services/
│   ├── licenseService.ts        # License API integration
│   ├── storage.service.ts       # AsyncStorage wrapper
│   ├── security.service.ts      # Biometric + security
│   └── backup.service.ts        # Backup/restore logic
├── hooks/
│   └── useCategories.ts         # Categories state management
├── types/
│   └── index.ts                 # TypeScript interfaces
└── constants/
    ├── colors.ts                # Color palette
    ├── fieldTypes.ts            # Field type definitions
    └── theme.ts                 # Theme configuration

admin-mongo/
├── app/
│   ├── api/                      # API routes
│   │   ├── request/route.ts     # License request endpoint
│   │   ├── activate/route.ts    # License activation endpoint
│   │   └── admin/               # Admin endpoints
│   │       ├── login/route.ts
│   │       ├── logout/route.ts
│   │       ├── requests/route.ts
│   │       └── approve/route.ts
│   ├── page.tsx                 # Landing page
│   ├── login/page.tsx           # Admin login
│   └── dashboard/page.tsx       # Admin dashboard
├── models/
│   ├── LicenseRequest.ts        # License request schema
│   └── ActiveLicense.ts         # Active license schema
├── lib/
│   └── db.ts                    # MongoDB connection
└── proxy.ts                     # CORS proxy configuration
```

---

## 🔐 Licensing Model & Flow

### Overview

CrypKey uses a **device-bound licensing system** where each license is tied to a specific device's unique identifier. This prevents unauthorized sharing and ensures one license per device.

### License States

```mermaid
stateDiagram-v2
    [*] --> Unlicensed
    Unlicensed --> RequestSubmitted: User submits request
    RequestSubmitted --> Pending: Stored in DB
    Pending --> Approved: Admin approves
    Pending --> Rejected: Admin rejects
    Approved --> Active: User activates with key
    Active --> Revoked: Admin revokes license
    Revoked --> PendingUnrevoke: User requests un-revoke
    PendingUnrevoke --> Active: Admin reactivates
    Active --> [*]: App unlocked
    Rejected --> [*]: User notified
    
    note right of Active
        **Self-Healing Logic:**
        1. Local=Revoked + Server=Active -> Auto-Restore
        2. Local=Revoked + Server=Deleted -> Auto-Reset
    end note
```

### Complete License Flow

#### 1. **Initial App Launch (Unlicensed Device)**

```typescript
// app/_layout.tsx
useEffect(() => {
  checkLicense();
}, []);

const checkLicense = async () => {
  const activated = await LicenseService.isActivated();
  if (!activated) {
    router.replace('/license/request');
  }
};
```

**Flow:**
1. App checks `expo-secure-store` for stored license key
2. If no key found → Navigate to License Request Screen
3. If key found → Proceed to Auth Screen

---

#### 2. **License Request Submission**

**User Action:** Fills out form with name, email, phone

```typescript
// services/licenseService.ts
async submitRequest(userData: { fullName, email, phone }) {
  const deviceId = await Device.osBuildId;
  const deviceInfo = {
    deviceId,
    deviceName: Device.deviceName,
    deviceModel: Device.modelName
  };
  
  await fetch(`${API_BASE_URL}/api/request`, {
    method: 'POST',
    body: JSON.stringify({ ...userData, ...deviceInfo })
  });
}
```

**Backend Processing:**

```typescript
// admin-mongo/app/api/request/route.ts
export async function POST(req: Request) {
  const { fullName, email, phone, deviceId, deviceName, deviceModel } = await req.json();
  
  // Check for existing request
  const existing = await LicenseRequest.findOne({ deviceId });
  if (existing) {
    return { error: 'Request already exists' };
  }
  
  // Create new request
  await LicenseRequest.create({
    fullName, email, phone,
    deviceId, deviceName, deviceModel,
    status: 'pending'
  });
}
```

**Database Record:**
```json
{
  "_id": "ObjectId",
  "fullName": "John Doe",
  "email": "john@example.com",
  "phone": "+1234567890",
  "deviceId": "unique-device-id-12345",
  "deviceName": "iPhone 14 Pro",
  "deviceModel": "iPhone15,2",
  "status": "pending",
  "createdAt": "2025-12-10T10:00:00.000Z"
}
```

---

#### 3. **Admin Review & Approval**

**Admin Dashboard Flow:**

1. Admin logs in at `/login`
2. Views all requests at `/dashboard`
3. Filters by status (pending/approved/rejected)
4. Clicks "Approve" on a request

**Approval Process:**

```typescript
// admin-mongo/app/api/admin/approve/route.ts
export async function POST(req: Request) {
  const { id } = await req.json();
  
  // Generate unique license key
  const licenseKey = generateLicenseKey(); // Format: XXXX-XXXX-XXXX-XXXX-XXXX
  
  // Update request
  await LicenseRequest.findByIdAndUpdate(id, {
    status: 'approved',
    generatedKey: licenseKey
  });
  
  return { success: true, licenseKey };
}
```

**License Key Format:**
- 5 segments of 4 characters each
- Characters: `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (no ambiguous chars)
- Example: `A3B7-K9M2-P4R6-T8V3-W5X9`

**Admin sends key to user** via email/phone (manual process)

---

#### 4. **License Activation**

**User Action:** Enters received license key in Activation Screen

```typescript
// services/licenseService.ts
async activateLicense(licenseKey: string) {
  const deviceId = await this.getDeviceId();
  
  const response = await fetch(`${API_BASE_URL}/api/activate`, {
    method: 'POST',
    body: JSON.stringify({ licenseKey, deviceId })
  });
  
  if (response.ok) {
    // Store key securely
    await SecureStore.setItemAsync('activated_license_key', licenseKey);
    return { success: true };
  }
}
```

**Backend Validation:**

```typescript
// admin-mongo/app/api/activate/route.ts
export async function POST(req: Request) {
  const { licenseKey, deviceId } = await req.json();
  
  // 1. Find request with this key
  const request = await LicenseRequest.findOne({ 
    generatedKey: licenseKey.toUpperCase() 
  });
  
  if (!request) {
    return { error: 'Invalid license key' };
  }
  
  // 2. Check if approved
  if (request.status !== 'approved') {
    return { error: 'License not approved' };
  }
  
  // 3. Verify device binding
  if (request.deviceId !== deviceId) {
    return { error: 'License belongs to different device' };
  }
  
  // 4. Check if already activated
  const existingActive = await ActiveLicense.findOne({ licenseKey });
  if (existingActive) {
    if (existingActive.deviceId === deviceId) {
      return { success: true, message: 'Already active' };
    } else {
      return { error: 'Key in use on another device' };
    }
  }
  
  // 5. Create active license
  await ActiveLicense.create({
    licenseKey,
    deviceId,
    userName: request.fullName,
    userEmail: request.email,
    status: 'active'
  });
  
  return { success: true };
}
```

---

#### 5. **Post-Activation**

After successful activation:
1. License key stored in `expo-secure-store`
2. App navigates to Auth Screen
3. User sets up master password + biometric
4. Full app access granted

---

---
### Self-Healing Architecture ("Deep Approach")

The system employs a **self-correcting state machine** to ensure the client always reflects the server's truth, rather than relying on stale local data.

**Problem:** A user might be stuck on the "Revoked" screen because a local flag is set, even if the admin has since deleted or reactivated the license.

**Solution:** The `LeafLayout` (`_layout.tsx`) performs a "Validate-Before-Redirect" check:
1.  **On Startup:** If a `revoked_license_key` exists locally.
2.  **API Check:** It validates this key with `POST /api/validate`.
3.  **Automatic Resolution:**
    -   **Server says `active`:** App automatically **reactivates** (restores access) and redirects Home.
    -   **Server says `not_found`:** App **cleans up** (deletes key) and redirects to Request Screen.
    -   **Server says `revoked`:** Only then does the app enforce the Revoked Screen.

This guarantees that admin actions (Delete/Reactivate) take effect immediately without requiring the user to reinstall the app.

---

### License Validation Rules

| Rule | Description | Enforcement |
|------|-------------|-------------|
| **Unique Device** | One license per device ID | Database unique constraint on `deviceId` |
| **Device Binding** | License only works on requesting device | Validated during activation |
| **Single Use** | License key can't be reused | Checked in `ActiveLicense` collection |
| **Approval Required** | Must be admin-approved | Status check before activation |
| **Persistent** | Stored securely on device | Expo SecureStore (encrypted) |

---

## 🛠️ Services Documentation

### 1. License Service ([services/licenseService.ts](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/licenseService.ts))

**Purpose:** Handle all license-related operations

#### Methods

##### [submitRequest(userData)](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/licenseService.ts#12-42)
Submits a new license request to the admin panel.

```typescript
interface UserData {
  fullName: string;
  email: string;
  phone: string;
}

await LicenseService.submitRequest({
  fullName: "John Doe",
  email: "john@example.com",
  phone: "+1234567890"
});
```

**Process:**
1. Retrieves device ID using `expo-device`
2. Collects device metadata (name, model)
3. Sends POST request to `/api/request`
4. Returns success/error

---

##### [activateLicense(licenseKey)](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/licenseService.ts#43-71)
Activates the app using a provided license key.

```typescript
await LicenseService.activateLicense("A3B7-K9M2-P4R6-T8V3-W5X9");
```

**Process:**
1. Gets current device ID
2. Sends activation request to `/api/activate`
3. Backend validates key and device binding
4. On success, stores key in SecureStore
5. Returns activation result

---

##### [isActivated()](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/licenseService.ts#72-79)
Checks if the app is currently activated.

```typescript
const activated = await LicenseService.isActivated();
// Returns: boolean
```

**Usage:** Called on app launch to determine navigation flow

---

##### [submitUnrevokeRequest(data)](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/licenseService.ts#47-82)
Submits a request to un-revoke (reactivate) a revoked license.

```typescript
await LicenseService.submitUnrevokeRequest({
  reasonType: "Mistakenly Revoked",
  reason: "I believe this was an error...",
  revokedLicenseKey: "OPTIONAL-KEY"
});
```

**Process:**
1.  Retrieves device ID automatically.
2.  Sends un-revoke request with reason and device context.
3.  Backend updates existing `ActiveLicense` with request details.

---

##### [getDeviceId()](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/licenseService.ts#231-235)
Retrieves unique device identifier.

```typescript
const deviceId = await LicenseService.getDeviceId();
// Returns: string (e.g., "ABC123-DEF456-GHI789")
```

**Source:** `Device.osBuildId` or `Device.osInternalBuildId`

---

### 2. Storage Service ([services/storage.service.ts](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/storage.service.ts))

**Purpose:** Manage password data persistence

#### Methods

##### [getData()](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/storage.service.ts#9-18)
Retrieves all categories and items from AsyncStorage.

```typescript
const categories = await StorageService.getData();
// Returns: Category[]
```

---

##### [saveData(categories)](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/storage.service.ts#19-28)
Saves categories to AsyncStorage.

```typescript
await StorageService.saveData(categories);
```

**Storage Key:** `password_manager_data`

---

##### [clearData()](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/storage.service.ts#29-38)
Removes all password data.

```typescript
await StorageService.clearData();
```

**Use Case:** Factory reset, logout, security breach

---

### 3. Security Service ([services/security.service.ts](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/security.service.ts))

**Purpose:** Handle authentication and security features

#### Methods

##### [isBiometricAvailable()](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/security.service.ts#13-24)
Checks if device supports biometric authentication.

```typescript
const available = await SecurityService.isBiometricAvailable();
// Returns: boolean
```

**Checks:**
- Hardware availability (`hasHardwareAsync()`)
- Biometric enrollment (`isEnrolledAsync()`)

---

##### [authenticate()](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/security.service.ts#25-47)
Prompts user for biometric or device passcode.

```typescript
const success = await SecurityService.authenticate();
```

**Features:**
- Fallback to device passcode
- Tracks failed attempts
- Auto-locks after 3 failures

---

##### [getFailedAttempts()](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/security.service.ts#48-57)
Returns current failed authentication count.

```typescript
const attempts = await SecurityService.getFailedAttempts();
// Returns: number (0-3)
```

---

##### [incrementFailedAttempts()](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/security.service.ts#58-70)
Increments failed attempt counter.

**Auto-Lockout:**
- After 3 failed attempts, deletes `password_manager_data`
- Preserves backup data
- User must restore from backup

---

##### [resetFailedAttempts()](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/security.service.ts#71-79)
Resets counter to 0 after successful authentication.

---

##### [deleteNormalData()](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/security.service.ts#80-89)
Deletes main password data (not backup).

**Triggered by:** 3 failed authentication attempts

---

##### [isLockedOut()](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/security.service.ts#90-95)
Checks if user is locked out.

```typescript
const lockedOut = await SecurityService.isLockedOut();
// Returns: boolean
```

---

##### [saveBackup(backupPath, data)](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/security.service.ts#96-114)
Saves backup to AsyncStorage and file system.

```typescript
await SecurityService.saveBackup('backup.json', JSON.stringify(categories));
```

**Storage Locations:**
1. AsyncStorage key: `password_manager_backup`
2. File system: `${documentDirectory}/backup.json`

---

##### [restoreFromBackup(backupPath)](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/security.service.ts#115-137)
Restores data from backup.

```typescript
const data = await SecurityService.restoreFromBackup('backup.json');
```

**Fallback Order:**
1. File system backup
2. AsyncStorage backup
3. Returns null if none found

---

##### [getBackupDirectory()](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/security.service.ts#138-145)
Returns file system backup directory path.

```typescript
const dir = SecurityService.getBackupDirectory();
// Returns: string | null
```

---

### 4. Backup Service ([services/backup.service.ts](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/backup.service.ts))

**Purpose:** Automated backup management

#### Methods

##### [autoBackup(categories)](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/backup.service.ts#178-187)
Automatically saves backup after data changes.

```typescript
await BackupService.autoBackup(categories);
```

**Called:** Every time categories are modified

---

##### [exportBackup(categories)](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/backup.service.ts#44-65)
Exports backup file for user download/sharing.

```typescript
const uri = await BackupService.exportBackup(categories);
```

**Returns:** File URI for sharing

---

##### [importBackup()](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/backup.service.ts#66-92)
Imports backup from user-selected file.

```typescript
const categories = await BackupService.importBackup();
```

**Process:**
1. Opens document picker
2. Reads JSON file
3. Validates structure
4. Returns parsed categories

---

## 💾 Database Models

### 1. LicenseRequest Model

**Collection:** `licenserequests`

**Schema:**

```typescript
{
  _id: ObjectId,
  fullName: String (required),
  email: String (required, indexed),
  phone: String (required),
  deviceId: String (required, unique),
  deviceName: String,
  deviceModel: String,
  displayMetrics: Object,
  status: 'pending' | 'approved' | 'rejected' (default: 'pending'),
  generatedKey: String (unique, sparse),
  adminNotes: String,
  emailSent: Boolean (default: false),      // Email tracking
  emailSentAt: Date,                        // Email tracking
  createdAt: Date (default: Date.now)
}
```

**Indexes:**
- `email`: For searching
- `deviceId`: Unique constraint
- `generatedKey`: Unique constraint (sparse)

**Example Document:**

```json
{
  "_id": "674e3a1b2c3d4e5f6a7b8c9d",
  "fullName": "Varun Singh",
  "email": "varun@example.com",
  "phone": "+919876543210",
  "deviceId": "android-build-12345",
  "deviceName": "Samsung Galaxy S23",
  "deviceModel": "SM-S911B",
  "status": "approved",
  "generatedKey": "A3B7-K9M2-P4R6-T8V3-W5X9",
  "adminNotes": "Auto-generated via Admin Dashboard",
  "createdAt": "2025-12-10T05:30:00.000Z"
}
```

---

### 2. ActiveLicense Model

**Collection:** `activelicenses`

**Schema:**

```typescript
{
  _id: ObjectId,
  licenseKey: String (required, unique),
  deviceId: String (required, unique),
  userName: String,
  userEmail: String,
  status: 'active' | 'revoked' (default: 'active'),
  activatedAt: Date (default: Date.now),
  lastValidatedAt: Date,
  ipAddress: String,
  unrevokeReason: String,        // Logic: Stores un-revoke reason
  unrevokeRequestedAt: Date      // Logic: Timestamp of un-revoke request
}
```

**Indexes:**
- `licenseKey`: Unique constraint
- `deviceId`: Unique constraint

**Example Document:**

```json
{
  "_id": "674e3b2c3d4e5f6a7b8c9d0e",
  "licenseKey": "A3B7-K9M2-P4R6-T8V3-W5X9",
  "deviceId": "android-build-12345",
  "userName": "Varun Singh",
  "userEmail": "varun@example.com",
  "status": "active",
  "activatedAt": "2025-12-10T06:00:00.000Z",
  "lastValidatedAt": "2025-12-10T10:30:00.000Z",
  "ipAddress": "192.168.1.103"
}
```

---

## 🌐 API Endpoints

### Base URL

```
Development: http://192.168.1.103:3000/api
Production: https://your-domain.com/api
```

---

### 1. Submit License Request

**Endpoint:** `POST /api/request`

**Purpose:** User submits a new license request from mobile app

**Request Body:**

```json
{
  "fullName": "John Doe",
  "email": "john@example.com",
  "phone": "+1234567890",
  "deviceId": "unique-device-id",
  "deviceName": "iPhone 14 Pro",
  "deviceModel": "iPhone15,2"
}
```

**Success Response (200):**

```json
{
  "success": true,
  "id": "674e3a1b2c3d4e5f6a7b8c9d"
}
```

**Error Responses:**

| Status | Error | Reason |
|--------|-------|--------|
| 400 | Missing required fields | Incomplete data |
| 409 | Request already exists | Device already has pending/approved request |
| 500 | Server Error | Database or server issue |

**Email Notification:** Admin receives email alert with user details when new request is submitted.

---

### 1a. Submit Un-revoke Request

**Endpoint:** `POST /api/request` (with `requestType: 'unrevoke'`)

**Purpose:** User requests reactivation of a revoked license.

**Request Body:**

```json
{
  "deviceId": "unique-device-id",
  "requestType": "unrevoke",
  "unrevocationReason": "Mistake: I paid the invoice..."
}
```

**Success Response (200):**

```json
{
  "success": true,
  "message": "Un-revoke request submitted successfully",
  "licenseKey": "EXISTING-LICENSE-KEY"
}
```

**Email Notification:** Admin receives email alert when user submits unrevoke request.

---

### 2. Activate License

**Endpoint:** `POST /api/activate`

**Purpose:** User activates app with received license key

**Request Body:**

```json
{
  "licenseKey": "A3B7-K9M2-P4R6-T8V3-W5X9",
  "deviceId": "unique-device-id"
}
```

**Success Response (200):**

```json
{
  "success": true
}
```

**Error Responses:**

| Status | Error | Reason |
|--------|-------|--------|
| 400 | Missing license key or device ID | Incomplete request |
| 401 | License belongs to different device | Device ID mismatch |
| 403 | License not approved yet | Status is still 'pending' |
| 404 | Invalid license key | Key not found in database |
| 409 | Key in use on another device | Already activated elsewhere |
| 500 | Server Error | Database or server issue |

---

### 2a. Validate License (Background Check)

**Endpoint:** `POST /api/validate`

**Purpose:** Periodic or startup validation of license status. Crucial for "Self-Healing" flow.

**Request Body:**

```json
{
  "licenseKey": "A3B7-K9M2-P4R6-T8V3-W5X9",
  "deviceId": "unique-device-id"
}
```

**Success Response (200):**

```json
{
  "valid": true,
  "status": "active" // or 'revoked', 'not_found'
}
```

**Status Codes:**
- `'active'` (License is valid, app remains unlocked)
- `'revoked'` (License revoked by admin, triggers Revoked Screen)
- `'not_found'` (License permanently deleted, triggers data cleanup & Request Screen)
- `'active'` (Fallback: Network error / Server error defaults to active to prevent lockout)

---

### 3. Admin Login

**Endpoint:** `POST /api/admin/login`

**Purpose:** Admin authentication

**Request Body:**

```json
{
  "password": "admin-password"
}
```

**Success Response (200):**

```json
{
  "success": true
}
```

**Sets Cookie:** `admin-session` (HttpOnly)

---

### 4. Admin Logout

**Endpoint:** `POST /api/admin/logout`

**Purpose:** Clear admin session

**Success Response (200):**

```json
{
  "success": true
}
```

---

### 5. Get All Requests

**Endpoint:** `GET /api/admin/requests`

**Purpose:** Fetch all license requests for admin dashboard

**Authentication:** Requires admin session cookie

**Success Response (200):**

```json
[
  {
    "_id": "674e3a1b2c3d4e5f6a7b8c9d",
    "fullName": "John Doe",
    "email": "john@example.com",
    "phone": "+1234567890",
    "deviceId": "unique-device-id",
    "deviceName": "iPhone 14 Pro",
    "deviceModel": "iPhone15,2",
    "status": "pending",
    "createdAt": "2025-12-10T05:30:00.000Z"
  }
]
```

---

### 6. Approve Request

**Endpoint:** `POST /api/admin/approve`

**Purpose:** Approve a license request and generate key

**Authentication:** Requires admin session cookie

**Request Body:**

```json
{
  "id": "674e3a1b2c3d4e5f6a7b8c9d"
}
```

**Success Response (200):**

```json
{
  "success": true,
  "licenseKey": "A3B7-K9M2-P4R6-T8V3-W5X9",
  "request": {
    "_id": "674e3a1b2c3d4e5f6a7b8c9d",
    "status": "approved",
    "generatedKey": "A3B7-K9M2-P4R6-T8V3-W5X9",
    ...
  }
}
```

**Error Responses:**

| Status | Error | Reason |
|--------|-------|--------|
| 404 | Request not found | Invalid ID |
| 500 | Server Error | Database or server issue |

---

### 7. Delete Request

**Endpoint:** `DELETE /api/admin/delete`

**Purpose:** Permanently deletes a license request and its active license.

**Authentication:** Requires admin session cookie

**Query Parameters:**
- `id`: The ID of the License Request

**Success Response (200):**

```json
{
  "success": true,
  "message": "License and request deleted successfully"
}
```

---

### 8. Send License Key via Email

**Endpoint:** `POST /api/admin/send-key`

**Purpose:** Manually send approved license key to user via email

**Authentication:** Requires admin session cookie

**Request Body:**

```json
{
  "id": "674e3a1b2c3d4e5f6a7b8c9d"
}
```

**Success Response (200):**

```json
{
  "success": true,
  "message": "License key sent successfully"
}
```

**Email Content:**
- Professional HTML template
- License key prominently displayed
- Activation instructions
- Sent to user's registered email

**Database Update:** Sets `emailSent: true` and `emailSentAt: Date` on the request.

**Error Responses:**

| Status | Error | Reason |
|--------|-------|--------|
| 400 | No license key found | Request not approved or missing key |
| 404 | Request not found | Invalid ID |
| 500 | Failed to send email | SMTP error or invalid credentials |

---

## 📧 Email Notification System

### Overview

CrypKey uses Nodemailer with Gmail SMTP to send automated email notifications to admins and users throughout the license management workflow.

### Email Service (`lib/emailService.ts`)

**Configuration:**
```typescript
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.GMAIL_EMAIL,
        pass: process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, ''),
    },
});
```

**Required Environment Variables:**
```env
GMAIL_EMAIL=your-email@gmail.com
GMAIL_APP_PASSWORD=your-16-char-app-password
EMAIL_FROM=your-email@gmail.com
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Email Templates

#### 1. Admin Alert - New License Request
- **Trigger:** User submits new license request
- **Recipient:** Admin email
- **Content:** User details (name, email, phone, device)
- **Action:** Link to admin dashboard

#### 2. Admin Alert - Unrevoke Request
- **Trigger:** User requests license reactivation
- **Recipient:** Admin email
- **Content:** User info and reason for unrevoke
- **Action:** Link to review request

#### 3. User Welcome - License Key Delivery
- **Trigger:** Admin clicks "Send Email" button
- **Recipient:** User's registered email
- **Content:** License key + activation instructions
- **Format:** Professional HTML with copyable key

#### 4. User Notification - Account Reactivated
- **Trigger:** Admin reactivates revoked license
- **Recipient:** User's registered email
- **Content:** Confirmation of reactivation
- **Action:** User can access app immediately

### Email Workflows

**New Request Flow:**
1. User submits request → Email sent to admin
2. Admin approves → License key generated
3. Admin clicks "Send Email" → User receives key
4. Database updated with `emailSent: true`

**Unrevoke Flow:**
1. User requests reactivation → Email sent to admin
2. Admin reviews and reactivates → Email sent to user
3. User regains access automatically

### Error Handling

- Email failures don't block main workflows
- Errors logged to console
- Admin notified via alert if manual email fails
- Non-blocking `.catch()` for automated emails

---

## 🔒 Security Features

### 🛡️ Production-Grade Security Architecture

CrypKeyApp has been upgraded to a **bank-level security architecture** following **OWASP 2024 Mobile Application Security Verification Standard (MASVS)** guidelines.

> [!IMPORTANT]
> **For detailed security documentation, architecture diagrams, and threat models, please refer to [SECURITY.md](SECURITY.md).**

### Key Security Highlights

1.  **Encryption at Rest**:
    *   **AES-256-CBC** standard encryption for all sensitive data.
    *   **HMAC-SHA256** integrity verification to detect tampering.
    *   **No Plain Text**: AsyncStorage now holds *only* encrypted blobs.

2.  **Secure Key Management**:
    *   **Session-Only Keys**: Decryption keys are derived on-demand and held loosely in memory. They are **never** persisted to disk.
    *   **PBKDF2-SHA256**: Key derivation uses **600,000 iterations** (OWASP 2024 standard).
    *   **Secure Cleanup**: Keys are overwritten with random data before being garbage collected upon lock.

3.  **Authentication & Privacy**:
    *   **Biometric + PIN**: Two-factor style authentication support.
    *   **Auto-Lock**: App automatically clears encryption keys after **5 minutes** of background inactivity.
    *   **Privacy Overlay**: blurred UI prevents data leakage in the OS app switcher.
    *   **Progressive Lockout**: 30-minute lockout after 5 failed attempts (instead of immediate data wipe).

4.  **Secure Backups**:
    *   Backups are **mandatorily encrypted** before export.
    *   No option to export plain-text data.

### Storage Security Hierarchy

| Data Type | Storage Method | Encryption | Purpose |
|:----------|:---------------|:-----------|:--------|
| **License Key** | Expo SecureStore | ✅ Hardware-backed | License validation |
| **Salt** | Expo SecureStore | ✅ Hardware-backed | Key derivation |
| **Session Keys** | **Memory Only** | ✅ Cleared on lock | Encryption/decryption |
| **Password Data** | AsyncStorage | ✅ AES-256 + HMAC | Main app data |
| **Backup Data** | FileSystem | ✅ AES-256 + HMAC | Recovery |
| **Failed Attempts** | AsyncStorage | ❌ (Non-sensitive) | Security tracking |

---

### 6. Backup & Recovery

**Automatic Backup:**
- Triggered on every data change
- Stored in two locations (AsyncStorage + FileSystem)
- Preserves data during lockout

**Manual Export/Import:**
- User can export backup as JSON file
- Import backup from file picker
- Useful for device migration

---

## 🚀 Deployment Guide

### Prerequisites

- Node.js 18+ installed
- MongoDB Atlas account or local MongoDB
- Expo CLI installed (`npm install -g expo-cli`)
- Admin panel password configured

---

### 1. Mobile App Deployment

#### Development

```bash
cd password-manager
npm install
npx expo start
```

**Scan QR code** with Expo Go app (iOS/Android)

---

#### Production Build

**iOS:**

```bash
# Configure EAS
eas build:configure

# Build for App Store
eas build --platform ios --profile production

# Submit to App Store
eas submit --platform ios
```

**Android:**

```bash
# Build APK
eas build --platform android --profile production

# Submit to Play Store
eas submit --platform android
```

---

### 2. Admin Panel Deployment

#### Environment Variables

Create [.env.local](file:///c:/Users/ADMIN/Desktop/work/password-manager/admin-mongo/.env.local) in `admin-mongo/`:

```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/password-manager
ADMIN_PASSWORD=your-secure-admin-password
NEXT_PUBLIC_API_URL=https://your-domain.com
```

---

#### Development

```bash
cd admin-mongo
npm install
npm run dev
```

Access at `http://localhost:3000`

---

#### Production (Vercel)

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel --prod
```

**Or use Vercel Dashboard:**
1. Connect GitHub repository
2. Set environment variables
3. Deploy automatically on push

---

### 3. Database Setup

#### MongoDB Atlas

1. Create cluster at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas)
2. Create database: `password-manager`
3. Create collections: `licenserequests`, `activelicenses`
4. Get connection string
5. Add to [.env.local](file:///c:/Users/ADMIN/Desktop/work/password-manager/admin-mongo/.env.local)

#### Indexes

```javascript
// licenserequests
db.licenserequests.createIndex({ "deviceId": 1 }, { unique: true })
db.licenserequests.createIndex({ "email": 1 })
db.licenserequests.createIndex({ "generatedKey": 1 }, { unique: true, sparse: true })

// activelicenses
db.activelicenses.createIndex({ "licenseKey": 1 }, { unique: true })
db.activelicenses.createIndex({ "deviceId": 1 }, { unique: true })
```

---

### 4. Update API Base URL

**Mobile App:**

Edit [services/licenseService.ts](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/licenseService.ts):

```typescript
const API_BASE_URL = 'https://your-production-domain.com/api';
```

**Rebuild app** after changing URL.

---

## 👤 User Flows

### Flow 1: New User Onboarding

```mermaid
sequenceDiagram
    participant U as User
    participant A as Mobile App
    participant B as Backend API
    participant D as Admin

    U->>A: Opens app (first time)
    A->>A: Check license
    A-->>U: Show License Request Screen
    U->>A: Fill form (name, email, phone)
    A->>B: POST /api/request
    B->>B: Create LicenseRequest (status: pending)
    B-->>A: Success
    A-->>U: "Request submitted! Admin will contact you"
    
    Note over D: Admin reviews request
    D->>B: POST /api/admin/approve
    B->>B: Generate license key
    B->>B: Update status to 'approved'
    B-->>D: Return license key
    D->>U: Send key via email/SMS
    
    U->>A: Enter license key
    A->>B: POST /api/activate
    B->>B: Validate key & device
    B->>B: Create ActiveLicense
    B-->>A: Success
    A->>A: Store key in SecureStore
    A-->>U: Navigate to Auth Screen
    U->>A: Set master password
    U->>A: Enable biometric
    A-->>U: Navigate to Home Screen
```

---

### Flow 2: Returning User

```mermaid
sequenceDiagram
    participant U as User
    participant A as Mobile App

    U->>A: Opens app
    A->>A: Check SecureStore for license
    A->>A: License found ✅
    A-->>U: Show Auth Screen
    U->>A: Enter master password
    A->>A: Validate password
    A->>A: Prompt biometric
    U->>A: Authenticate (Face ID/Fingerprint)
    A->>A: Authentication success
    A-->>U: Navigate to Home Screen
```

---

### Flow 3: Failed Authentication Lockout

```mermaid
sequenceDiagram
    participant U as User
    participant A as Mobile App
    participant S as SecurityService

    U->>A: Enter wrong password (Attempt 1)
    A->>S: incrementFailedAttempts()
    S->>S: attempts = 1
    A-->>U: "Incorrect password (2 attempts left)"
    
    U->>A: Enter wrong password (Attempt 2)
    A->>S: incrementFailedAttempts()
    S->>S: attempts = 2
    A-->>U: "Incorrect password (1 attempt left)"
    
    U->>A: Enter wrong password (Attempt 3)
    A->>S: incrementFailedAttempts()
    S->>S: attempts = 3
    S->>S: deleteNormalData()
    S->>S: Delete 'password_manager_data'
    A-->>U: "Locked out! Restore from backup"
    
    U->>A: Go to Settings → Restore Backup
    A->>S: restoreFromBackup()
    S->>S: Read backup data
    S-->>A: Return backup data
    A->>A: Save to storage
    A->>S: resetFailedAttempts()
    A-->>U: "Data restored successfully"
```

---

### Flow 4: License Un-revocation

```mermaid
sequenceDiagram
    participant U as User
    participant A as Mobile App
    participant B as Backend
    participant D as Admin Dashboard

    Note over U, A: License is Revoked
    U->>A: Open App / Check Status
    A->>B: Validate License
    B-->>A: Status: Revoked
    A-->>U: Show "Account Revoked" Screen

    U->>A: Select Reason & Submit
    A->>B: POST /api/request (unrevoke)
    B->>B: Update ActiveLicense (unrevokeReason)
    B-->>A: Success
    A-->>U: Show "Request Under Review"

    Note over D: Admin Dashboard
    D->>B: GET /api/admin/requests
    B-->>D: Return requests (inc. un-revoke)
    D-->>A: Admin sees "Un-revoke" badge
    A->>D: Click "Reactivate"
    D->>B: Update Status -> Active
    
    U->>A: Click "Check Status"
    A->>B: Validate License
    B-->>A: Status: Active
    A-->>U: Access Restored
```

---

### Flow 5: Admin Approval Workflow

```mermaid
sequenceDiagram
    participant A as Admin
    participant D as Dashboard
    participant B as Backend

    A->>D: Login with password
    D->>B: POST /api/admin/login
    B-->>D: Set session cookie
    D-->>A: Navigate to Dashboard
    
    A->>D: View requests
    D->>B: GET /api/admin/requests
    B-->>D: Return all requests
    D-->>A: Display table with filters
    
    A->>D: Search "John Doe"
    D->>D: Filter locally
    D-->>A: Show filtered results
    
    A->>D: Click "Approve" on request
    D->>B: POST /api/admin/approve {id}
    B->>B: Generate license key
    B->>B: Update request status
    B-->>D: Return license key
    D-->>A: Show key in modal
    A->>A: Copy key
    A->>A: Send to user via email/SMS
```

---

## 📊 Data Flow Diagram

```mermaid
graph LR
    subgraph "Mobile App"
        A[User Input] --> B[Components]
        B --> C[useCategories Hook]
        C --> D[StorageService]
        D --> E[AsyncStorage]
        
        B --> F[SecurityService]
        F --> G[SecureStore]
        F --> H[LocalAuth]
        
        B --> I[LicenseService]
        I --> J[API Calls]
    end
    
    subgraph "Backend"
        J --> K[Next.js API Routes]
        K --> L[MongoDB]
        L --> M[LicenseRequest Collection]
        L --> N[ActiveLicense Collection]
    end
    
    subgraph "Admin Panel"
        O[Admin UI] --> K
        K --> O
    end
```

---

## 🎨 UI/UX Features

### Color Palette System

- **Dynamic Colors:** Each category/item gets a unique color from `DEEP_PALETTE`
- **Custom Colors:** Users can select custom colors via color picker
- **Color Persistence:** Selected colors flow through navigation (HomeScreen → CategoryDetailScreen → ItemDetailScreen)

### Design Principles

1. **Deep Approach:** Premium, modern UI with glassmorphism and shadows
2. **Micro-animations:** Smooth transitions and hover effects
3. **Responsive:** Adapts to different screen sizes
4. **Accessibility:** High contrast, readable fonts, clear icons

### Key Components

- **Emoji/Icon/Image Pickers:** Rich selection for categories and items
- **Password Generator:** Customizable password generation with strength indicator
- **Field Types:** Text, Password, Email, URL, Number, Date, Textarea, Image, File
- **Search & Filter:** Real-time search and bookmark filtering
- **Backup/Restore:** One-tap backup export and import

---

## 🔧 Configuration

### Mobile App Config ([app.json](file:///c:/Users/ADMIN/Desktop/work/password-manager/app.json))

```json
{
  "expo": {
    "name": "CrypKey",
    "slug": "password-manager",
    "version": "1.0.0",
    "scheme": "password-manager",
    "platforms": ["ios", "android"],
    "plugins": [
      "expo-secure-store",
      "expo-local-authentication",
      "expo-document-picker",
      "expo-image-picker",
      "expo-file-system"
    ]
  }
}
```

### Admin Panel Config ([next.config.ts](file:///c:/Users/ADMIN/Desktop/work/password-manager/admin-mongo/next.config.ts))

```typescript
const nextConfig = {
  reactStrictMode: true,
  env: {
    MONGODB_URI: process.env.MONGODB_URI,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD
  }
};
```

---

## 📝 Best Practices

### Security

1. **Never hardcode** API URLs or passwords in production
2. **Use environment variables** for sensitive configuration
3. **Validate all inputs** on both client and server
4. **Implement rate limiting** on API endpoints
5. **Use HTTPS** in production
6. **Encrypt sensitive data** before storing in AsyncStorage

### Code Quality

1. **TypeScript strict mode** enabled
2. **Consistent naming conventions** (camelCase for variables, PascalCase for components)
3. **Component-based architecture** for reusability
4. **Custom hooks** for shared logic
5. **Error handling** with try-catch and user-friendly messages

### Performance

1. **Lazy loading** for modals and screens
2. **Memoization** with `useMemo` for expensive computations
3. **Virtualized lists** for large datasets
4. **Optimized images** with proper compression
5. **Debounced search** to reduce re-renders

---

## 🐛 Troubleshooting

### Common Issues

#### 1. "License check failed"

**Cause:** Network error or API unreachable

**Solution:**
- Check API_BASE_URL in [licenseService.ts](file:///c:/Users/ADMIN/Desktop/work/password-manager/services/licenseService.ts)
- Ensure backend is running
- Verify network connectivity

---

#### 2. "Device ID mismatch"

**Cause:** Trying to activate on different device

**Solution:**
- Request new license for the new device
- Each device needs its own license

---

#### 3. "Locked out after 3 attempts"

**Cause:** Failed authentication 3 times

**Solution:**
- Go to Settings → Restore from Backup
- Select backup file
- Data will be restored

---

#### 4. "MongoDB connection failed"

**Cause:** Invalid connection string or network issue

**Solution:**
- Verify `MONGODB_URI` in [.env.local](file:///c:/Users/ADMIN/Desktop/work/password-manager/admin-mongo/.env.local)
- Check MongoDB Atlas IP whitelist
- Ensure database user has correct permissions

---

## 📞 Support & Maintenance

### Monitoring

- **License Requests:** Monitor pending requests in admin dashboard
- **Active Licenses:** Track active installations
- **Failed Activations:** Log activation errors for debugging

### Updates

- **Mobile App:** Use EAS Update for OTA updates
- **Admin Panel:** Deploy via Vercel with automatic deployments
- **Database:** Regular backups via MongoDB Atlas

### Backup Strategy

1. **User Backups:** Automatic + manual export
2. **Database Backups:** MongoDB Atlas automated backups
3. **Code Backups:** Git version control

---

## 🎯 Future Enhancements

### Planned Features

1. **License Expiration:** Time-based licenses
2. **Multi-Device Support:** Premium tier with multiple devices
3. **Cloud Sync:** Optional cloud backup
4. **Team Sharing:** Shared password vaults
5. **2FA:** Two-factor authentication
6. **Audit Logs:** Track password access
7. **Password Health:** Weak password detection
8. **Auto-fill:** Browser extension integration

---

## 📄 License

This project uses a proprietary device-bound licensing system. Each installation requires admin approval and a unique license key.

---

## 👨‍💻 Development Team

- **Developer:** Varun Singh
- **Project:** CrypKey
- **Version:** 1.0.0

---

## 📚 Additional Resources

- [Expo Documentation](https://docs.expo.dev/)
- [Next.js Documentation](https://nextjs.org/docs)
- [MongoDB Documentation](https://docs.mongodb.com/)
- [React Native Documentation](https://reactnative.dev/)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)

---

**End of Documentation**

Built with ❤️ by **github.com/AryanGuptaGithub**
