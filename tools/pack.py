"""Binary map data is stored as base64 inside JSON, because some web hosts offer .bin files only as downloads."""
import base64, json
def save(path, data): open(path, 'w').write(json.dumps({'b64': base64.b64encode(bytes(data)).decode()}))
