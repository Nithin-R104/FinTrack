# AWS deployment of the FinTrack AI advisor

Deployment performed: **30 October 2026**. This document records the infrastructure
work completed outside the application repository and the checks observed at that
time. It is not a live service-status report.

## Purpose and architecture

The advisor originally depended on Ollama and Phi-4-mini running on a laptop.
Moving those services to AWS removed the requirement to keep that laptop on.

```text
User -> Vercel frontend -> Render backend
     -> authenticated ngrok HTTPS endpoint
     -> Ollama / Phi-4-mini on AWS EC2
```

The frontend and backend hosting stayed unchanged. The existing protected ngrok
URL and bearer authentication key were retained, so no application code or Render
environment-variable changes were required for this migration. The earlier
backend support for `OLLAMA_API_KEY` remains necessary.

## Infrastructure configuration

| Setting | Deployed configuration |
| --- | --- |
| AWS service | EC2 |
| Region | Sydney (`ap-southeast-2`) |
| Instance type | `m7i-flex.large` |
| CPU / memory | 2 vCPUs / 8 GiB |
| Operating system | Ubuntu Server 24.04 LTS, x86-64 |
| Disk | 20 GiB |
| Model | `phi4-mini:latest`, approximately 2.5 GB download |
| Ollama listener | `127.0.0.1:11434` |
| SSH inbound access | Administrator's IP only |

## Work completed

1. Connected to the EC2 instance using SSH and the key pair selected at launch.
   Restricted the downloaded private key's Windows file permissions so SSH would
   accept it. Confirmed the instance's health checks and available resources.
2. Installed Ollama using its official Linux installer and downloaded the model:

   ```bash
   curl -fsSL https://ollama.com/install.sh -o /tmp/fintrack-ollama-install.sh
   sh /tmp/fintrack-ollama-install.sh
   ollama pull phi4-mini:latest
   ```

3. Installed the official Linux ngrok agent. Transferred the existing agent
   configuration and bearer-token traffic policy over SSH. Restricted these files
   to the service user with file mode `600`.
4. Stopped the laptop's old ngrok process and started the AWS tunnel on the same
   endpoint. This resolved the duplicate-endpoint error during the handover.
5. Enabled `ollama.service` and `fintrack-tunnel.service` through `systemd` so both
   start automatically with the instance. Configured the tunnel to restart after
   a process failure. Set `OLLAMA_KEEP_ALIVE=-1` and `OLLAMA_NUM_PARALLEL=1` to keep
   the model resident and process one inference at a time.
6. Verified the migrated endpoint and existing Render integration using synthetic
   financial data, without accessing a deployed user's account.

## Deployment verification results

| Check performed on 30 October 2026 | Observed result |
| --- | --- |
| EC2 instance health | 3/3 checks passed |
| Ollama and tunnel startup configuration | Both enabled and active |
| Model installation | `phi4-mini:latest` listed |
| Listener exposure | Ollama bound to localhost; port 11434 not opened publicly |
| Public API request without bearer key | HTTP 401 |
| Render `/api/ai/status` | `available: true`, `modelLoaded: true` |
| Application AI-service test through AWS tunnel | HTTP 200, `source: "phi4-mini"`, no warning |
| Synthetic advisor request duration | Approximately 54.7 seconds |
| Laptop ngrok processes after migration | Zero |

The generation check called the application's AI service with invented income and
expense values. It verified inference through AWS, rather than an authenticated
end-to-end browser session. These results describe that test, not a response-time
guarantee for all users.

## Operation and cost

Users continue using the original Vercel frontend link. The laptop and its local
tunnel launcher are no longer required. AWS, Ollama, ngrok, and Render must remain
available, and the ngrok account's usage limits still apply.

The displayed EC2 compute rate at setup was USD 0.1197/hour: approximately USD 40.22
for 14 days continuously. Storage, public IPv4, and applicable transfer are extra.
The account showed the Free Plan and USD 100 in credits at setup. No automatic
shutdown was scheduled. Stop the instance when the project ends, and review any
retained storage or IP resources separately.

Administrators can check the remote services with:

```bash
systemctl status ollama fintrack-tunnel
journalctl -u ollama -u fintrack-tunnel --no-pager -n 50
```

Private keys, ngrok authtokens, bearer keys, and credential-bearing configuration
files are intentionally excluded from this repository.
