TO RUN this container.

1) Go inside of the folder.
```
cd FYP_initial_analyzer
```

2) Build the container image
```
docker build -t pe-pipeline:version0.4
```

3) Run the container image
```
docker run -d --name pe-analyzer --rm -p 3002:3002 pe-pipeline:version0.4
```

4) To view the Logs use this command
```
docker logs -f pe-analyzer
```

Useful End points

- To view the status of the container run using a simple GET request
```
curl http://localhost:3002/health
```

- To send a file use POST method with the following content
```
# Encode and send in one line (Linux/macOS)
curl -X POST http://localhost:3002/analyze \
  -H "Content-Type: application/json" \
  -d "{\"binary_b64\": \"$(base64 -w0 sample.exe)\"}"
```
