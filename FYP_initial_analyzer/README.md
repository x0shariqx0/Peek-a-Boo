# PE Analysis Pipeline

1) Go inside of the folder.
```bash
cd FYP_initial_analyzer
```

2) Build the container image
```bash
docker build -t pe-pipeline:version0.4 .
```

3) Run the container image
```bash
docker run -d --name pe-analyzer --rm -p 3002:3002 pe-pipeline:version0.4
```

4) To view the Logs use this command
```bash
docker logs -f pe-analyzer
```

## Useful End points

- To view the status of the container run using a simple GET request
```bash
curl http://localhost:3002/health
```

- To send a file use POST method with the following content
```bash
# Encode and send in one line (Linux/macOS)
curl -X POST http://localhost:3002/analyze \
  -H "Content-Type: application/json" \
  -d "{\"binary_b64\": \"$(base64 -w0 sample.exe)\"}"
```
