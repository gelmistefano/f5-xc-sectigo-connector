import base64
import os
import subprocess
import tempfile
import uuid
import tempfile
from flask import Flask, request, jsonify

app = Flask(__name__)

@app.route("/encrypt", methods=["POST"])
def encrypt_key():
  server_url = os.environ.get("F5_API_BASE_URL")
  p12_psk = os.environ.get("VES_P12_PASSWORD")
  if not server_url or not p12_psk:
    return jsonify({"error": "Missing vesctl configuration"}), 500
  
  # Generate vesconfig if not exists
  vesctl_config = "/app/.vesconfig"
  if not os.path.exists(vesctl_config):
    try:
      with open(vesctl_config, "w") as f:
        f.write(f"server-urls: {server_url}/api\n")
        f.write(f"p12-bundle: /app/api-client.p12\n")
    except Exception as e:
      return jsonify({"error": f"Failed to create vesctl config: {str(e)}"}), 500
  
  data = request.get_json()
  private_key = data.get("private_key")
  if not private_key:
    return jsonify({"error": "private_key is required"}), 400

  with tempfile.TemporaryDirectory() as tmpdir:
    # Genera file temporanei unici
    tmp_id = uuid.uuid4().hex
    key_file = os.path.join(tmpdir,f"key_{tmp_id}.pem")
    pubkey_file = os.path.join(tmpdir,f"pubkey_{tmp_id}")
    policy_file = os.path.join(tmpdir,f"policy_{tmp_id}")
    blindfold_file = os.path.join(tmpdir,f"blindfold_{tmp_id}")

    try:
      with open(key_file, "w") as f:
        f.write(base64.b64decode(private_key).decode("utf-8"))

      subprocess.check_call(["/usr/local/bin/vesctl", "--config", "/app/.vesconfig", "request", "secrets", "get-public-key"], stdout=open(pubkey_file, "w"), )

      subprocess.check_call([
        "/usr/local/bin/vesctl", "--config", "/app/.vesconfig", "request", "secrets", "get-policy-document",
        "--namespace", "shared", "--name", os.getenv("VES_POLICY_NAME", "ves-io-allow-volterra")
      ], stdout=open(policy_file, "w"))
    
      # Cifra chiave
      subprocess.check_call([
        "/usr/local/bin/vesctl", "--config", "/app/.vesconfig", "request", "secrets", "encrypt",
        "--policy-document", policy_file,
        "--public-key", pubkey_file,
        key_file
      ], stdout=open(blindfold_file, "w"))
    
      # Estrai solo la linea finale (base64 blindfold)
      with open(blindfold_file, "r") as f:
        lines = f.readlines()
        if not lines:
          return jsonify({"error": "Empty encryption result"}), 500
        blindfolded = lines[-1].strip()

      return jsonify({"encrypted_key": blindfolded})
      
    except subprocess.CalledProcessError as e:
      return jsonify({"error": f"vesctl error: {str(e)}"}), 500

    finally:
      # Cleanup
      for f in [key_file, pubkey_file, policy_file, blindfold_file]:
        if os.path.exists(f):
          os.remove(f)
          
if __name__ == '__main__':
	app.run(host='0.0.0.0', port=5000)