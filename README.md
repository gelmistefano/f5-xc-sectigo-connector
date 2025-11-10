# Sectigo Integration for F5 Distributed Cloud  

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)  
[![Node.js](https://img.shields.io/badge/node-%3E%3D18-green.svg)](https://nodejs.org)  
[![Docker](https://img.shields.io/badge/docker-ready-blue)](https://www.docker.com/)

## 📌 Overview

This project provides a custom *unofficial* connector to integrate **Sectigo Enterprise Certificate** with **F5 Distributed Cloud (XC)**.  
It is designed to run in a containerized environment (Docker, and Kubernetes in the future) and supports asynchronous workflows through dedicated workers.  

The project is organized as a **monorepo**, with the following key components:

- **Backend API**: handles REST requests for certificate creation and lifecycle management  
- **Worker**: asynchronously processes certificate requests, interacting with Sectigo and F5 XC  
- **Renew Worker**: automatically renews certificates based on expiration thresholds  
- **Blindfold Encryptor**: external service for encrypting private keys  
- **MongoDB**: persistence layer for certificates and metadata  
- **Nginx**: reverse proxy for the backend API
- **Frontend**: a simple UI for managing certificates (optional)

## 🏗️ Architecture

```mermaid
---
title: Sectigo Integration for F5 Distributed Cloud Architecture
---
flowchart TD
    User([User / Frontend])
    CICD([CI/CD Pipeline / Postman])
    Backend([Backend API])
    Middleware([Middleware NGINX])
    Worker([Worker])
    Sectigo([Sectigo API])
    Blindfold([Blindfold Encryptor])
    F5XC([F5 Distributed Cloud])
    Mongo[(MongoDB)]

    User --> Middleware
    CICD --> Middleware
    Middleware --> Backend
    Backend --> Worker
    Worker --> Middleware
    Backend --> Middleware
    Middleware --> Blindfold
    Backend --> Mongo
    Backend --> Sectigo
    Backend --> F5XC
```

### Main Flow

In this flow, the user or CI/CD pipeline sends a request to create a certificate. The backend API processes the request, saves it to MongoDB, and the worker picks it up for further processing.
Each API call is routed through the middleware NGINX, but in this diagram is removed to simplify the flow.

```mermaid
sequenceDiagram

  title Certificate Management Flow

  participant F as Frontend / CI/CD Pipeline 
  participant W as Worker
  participant DB as Database (MongoDB)
  participant B as Backend API
  participant Bf as Blindfold Encryptor
  participant S as Sectigo API
  participant F5 as F5 Distributed Cloud

  note over F: Request new certificate
  F ->> B: POST /api/v2/certificates
  B --> DB: Save certificate request (status: accepted)
  B ->> F: 201 Created, return certificate ID

  critical Run every "WORKER_SLEEP" seconds
    W ->>+ B: GET /api/v2/certificates?status=accepted&limit=1
    B ->>- W: Give oldest accepted certificate request, if any

    opt If request pending
    note over F, F5: CSR Generation Process, Private Key Encryption
      W ->>+ B: PATCH /<id>/csr
      B ->> B: Generate private key and CSR
      B ->>+ Bf: POST /vesctl/encrypt
      Bf ->>- B: Return encrypted private key
      B --> DB: Update document with CSR and encrypted private key
      B ->>- W: Return status: csr_generated

      critical Sectigo Signing Process
        note over F, F5: Sectigo Integration Process
        W ->>+ B: PATCH /<id>/sign
        B ->>+ S: POST /api/v1/certificates
        S ->>- B: Accept CSR and return request ID
        B --> DB: Save Sectigo request ID and update status
        B ->>- W: Return status: sectigo_sent
        note over F5, S: Signing Request Process
      

        loop Check Sectigo Signing Status until signed or failed
          W ->>+ B: GET /<id>/sign
          B ->>+ S: GET /api/v1/certificates/<sectigo_request_id>/status
          S ->>- B: Return signing status
          B --> DB: Update status based on Sectigo response
          B ->>- W: Return signing status: sectigo_signed or waiting
          note over F5, S: Signing Verification Process
        end


        opt If Sectigo signed
          W ->>+ B: GET /<id>/certificate
          B ->>+ S: GET /api/v1/certificates/<sectigo_request_id>
          S ->>- B: Return signed certificate chain
          B --> DB: Save signed certificate and update status
          B ->>- W: Return status: certificate_ready
          note over F5, S: Certificate Download Process
        end
      end

      critical F5 Upload Process
        note over F, F5: Upload Certificate to F5 XC
        W ->>+ B: PATCH /<id>/upload
        B ->>+ F5: POST /api/config/namespaces/<NAMESPACE>/certificates
        F5 ->>- B: Return upload status
        B ->>+ F5: GET /api/config/namespaces/<NAMESPACE>/certificates/<certificate_id>
        F5 ->>- B: Return uploaded certificate details, verify upload
        B --> DB: Update certificate document with upload status
        B ->>- W: Return status: issued
        note over F5, S: Certificate Upload Process
      end
    end
  end
```

### Renewal Flow

The renewal process follows the same logic as the creation process. To renew a certificate, its status is set to “accepted” and the worker will execute its instructions as for the creation of a new certificate, skipping all operations already performed (CSR creation, private key, etc.).
Interactions will only take place between the backend and the external APIs of Sectigo and F5 Distributed Cloud, overwriting the old certificate with a new one.

The search for certificates to be renewed and their request for status change is carried out by a dedicated worker.

```mermaid
sequenceDiagram

  title Automatic Certificate Renew Flow

  participant RW as Renew Worker
  participant B as Backend API
  participant W as Worker
  participant S as Sectigo API
  participant F5 as F5 Distributed Cloud

  note over RW: Cronjob starts
  RW ->>+ B: GET /api/v2/certifcates?state=accepted&expiresIn=X
  B ->>- RW: Return list of certificates that will expire in X days
  
  loop For each request
      RW ->>+ B: PATCH /<id>/renew
      B ->>- RW: Return status: accepted
  end

  critical 
    note over W, B: Start Main Flow
    W ->>+ B: GET /api/v2/certificates?status=accepted&limit=1
    B ->>- W: Give oldest accepted certificate request

    critical Sectigo Renew Process
        W ->>+ B: PATCH /<id>/sign
        B ->>+ S: POST /api/v1/certificates/<id>/renew
        S ->>- B: Accept CSR and return request ID
        B ->>- W: Return status: sectigo_sent
        note over F5, S: Renew Request Process
      

        loop Check Sectigo Signing Status until signed or failed
          W ->>+ B: GET /<id>/sign
          B ->>+ S: GET /api/v1/certificates/<sectigo_request_id>/status
          S ->>- B: Return signing status
          B ->>- W: Return signing status: sectigo_signed or waiting
          note over F5, S: Signing Verification Process
        end


        opt If Sectigo signed
          W ->>+ B: GET /<id>/certificate
          B ->>+ S: GET /api/v1/certificates/<sectigo_request_id>
          S ->>- B: Return signed certificate chain
          B ->>- W: Return status: certificate_ready
          note over F5, S: Certificate Download Process
        end
      end

      critical F5 Upload Process
        W ->>+ B: PATCH /<id>/upload
        B ->>+ F5: POST /api/config/namespaces/<NAMESPACE>/certificates/<common-name>
        F5 ->>- B: Return upload status
        B ->>+ F5: GET /api/config/namespaces/<NAMESPACE>/certificates/<certificate_id>
        F5 ->>- B: Return uploaded certificate details, verify upload
        B ->>- W: Return status: issued
        note over F5, S: Certificate Upload Process
      end
  end 

```

## 📋 Example Request

### Create new Certificate:

```
POST /api/v2/certificates
Content-Type: application/json

{
  "common_name": "cn.example.com",
  "organization_name": "OU",
  "country": "IT",
  "state": "Italy",
  "locality": "City"
}
```

**Response:**

```json
{
  "id": "certificate_id"
}
```

### Verify Status
```
GET /api/v2/certificates/<certificate_id>
```

**Response:**

```json
{
    "_id": "<certificate_id>",
    "status": "accepted", // Can be: accepted, csr_generated, sectigo_sent, sectigo_signed, certificate_ready, issued, sectigo_error, f5xc_error, error
    "privateKey": "", // Populated after status csr_generated
    "commonName": "<common_name>",
    "organizationName": "<OU>",
    "country": "<2 LETTER COUNTRY>",
    "state": "<state>",
    "locality": "<locality>",
    "sans": [
        "<DNS.1>",
        "<DNS.2>",
        "..."
    ],
    "comment": "",
    "createdAt": "2025-08-05T14:08:14.288Z",
    "updatedAt": "2025-08-05T14:11:36.898Z",
    "csr": "", // Populated after status csr_generated
    "sectigoId": "", // Populated after status sectigo_sent
    "certificate": "", // Populated after certificate_ready
    "error_message": "", // Populated if status contains error
    "expiresAt": "2025-09-04T23:59:59.000Z", // Populated after status issued
    "f5xcUid": "", // Populated after status issued
    "renew": false // True if renewed
}
```

### GET all certificates generated
```
GET /api/v2/certificates
```

**Response:**

```json
{
  "items": [],
  "count": X, // items.length()
  "error": false,
  "error_message": "..." // Present if error = true
}
```

### Renew a Certificate:

```
PATCH /api/v2/certificates/<id>/renew
```

**Response:**

```json
{
  "status": "accepted"
}
```

## 🔑 Environment Variables

| Variable                | Description                                      | Default Value           |
|:-----------------------:|:------------------------------------------------:|:-----------------------:|
| `LOG_LEVEL`             | Logging level (DEBUG, INFO, WARN, ERROR)         | `INFO`                  |
| `F5_API_BASE_URL`       | F5 XC API base URL                               | `https://<f5-xc-tenant-id>.console.ves.volterra.io`                      |
| `F5_API_KEY`            | F5 XC API key                                    |                      |
| `F5_NAMESPACE`          | F5 XC namespace for resources                    | `default`               |
| `VES_P12_PASSWORD`      | Password for VES P12 certificate                 |  |
| `SECTIGO_API_BASE_URL`  | Sectigo API base URL                             | `https://<customer-id>.enroll.<environment>.sectigo.com` |
| `SECTIGO_CLIENT_ID`     | Sectigo client ID                                |                       |
| `SECTIGO_CLIENT_SECRET` | Sectigo client secret                            |                       |
| `WORKER_SLEEP`          | Sleep time for worker in seconds                 | `30` |
| `RENEW_DAYS`            | Days before expiration to renew certificates     | `10` |
| `CRON_SCHEDULE`         | CRON schedule for renewal worker                 | `0 3 * * *` |

*Other variables present in .env file must be remain the same, do not change it.*

## ⚙️ Setup with Docker Compose

### Requirements

- Docker >= 24
- Docker Compose >= 2.0

### Start

1. Clone the repository:

 ```bash
git clone https://github.com/gelmistefano/f5-xc-sectigo-connector.git
cd f5-xc-sectigo-connector
```

2. Copy the environment file:

```bash
cp .env.example .env
```

3. Update the `.env` file with your Sectigo and F5 XC credentials.
4. Copy F5 Distributed Cloud Certificate Token into `blindfold-encryptor/certs`
5. Rename certificate as `api-client.p12`
```bash
cp ~/<your-f5-xc-cert.p12 ./blindfold-encryptor/certs/api-client.p12
```
6. Start the services:

```bash
docker compose build
docker compose up -d
```

## 🔗 API Overview

- `GET /api/v2/certificates`
List all certificates with optional filters (status, expiresIn, sort)

- `GET /api/v2/certificates/<id>`
Get certificate details by ID

- `POST /api/v2/certificates`
Create a certificate request (initial status: accepted)

- `PATCH /api/v2/certificates/<id>/csr`
Generate private key and CSR, encrypt private key with Blindfold Encryptor (status: csr_generated)

- `PATCH /api/v2/certificates/<id>/sign`
Send CSR to Sectigo for signing (status: sectigo_sent)

- `GET /api/v2/certificates/<id>/sign`
Check Sectigo signing status (status: sectigo_signed)

- `GET /api/v2/certificates/<id>/certificate`
Download signed certificate from Sectigo and save it into DB (status: certificate_ready)

- `PATCH /api/v2/certificates/<id>/upload`
Upload certificate to F5 Distributed Cloud (status: issued)

- `PATCH /api/v2/certificates/<id>/renew`
Trigger certificate renewal process (status: accepted)

## 📸 Screenshots
![Frontend Screenshot](./images/dashboard.png)

This is a simple frontend dashboard to manage certificates.
In this example, there is some sample content displayed on the dashboard with different states (e.g., pending, issued, error).

It is optional and can be disabled by not starting the `frontend` service in the Docker Compose file.


## 📄 License
This project is released under the Apache 2.0 License.
For more details, see the [LICENSE](LICENSE) file.

## 🙌 Contributing
Contributions and bug reports are welcome!
If you have suggestions for improvements or find issues, please open an issue or submit a pull request.

## Disclaimer
This repo is not official supported or associated with F5.
