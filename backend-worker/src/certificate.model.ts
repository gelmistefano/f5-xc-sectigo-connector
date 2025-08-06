export interface CertificateRequest {
  _id?: string;
  status: "accepted" | "pending" | "csr_generated";
  privateKey?: string;
  commonName: string;
  organizationName?: string;
  country?: string;
  state?: string;
  locality?: string;
  sans?: string[];
  comment?: string;
  csrData?: CSRData;
  createdAt: Date;
  updatedAt: Date;
  expiresAt?: Date;
}

export interface CSRData {
  commonName: string;
  organizationName?: string;
  organizationalUnit?: string;
  country?: string;
  state?: string;
  locality?: string;
  sans?: string[];
}
