"""Restore split images locally. Standard library only; never fetch a URL."""
import argparse, hashlib, json, os
from pathlib import Path, PurePosixPath

def blob_sha(data):
    return hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()

def safe_path(root, name):
    p = PurePosixPath(name)
    if not name or p.is_absolute() or '..' in p.parts or '\\' in name:
        raise ValueError('Unsafe repository path: '+name)
    out = (root/name).resolve()
    if not out.is_relative_to(root.resolve()):
        raise ValueError('Path escapes repository: '+name)
    return out

def restore(manifest, root):
    for image in manifest['images']:
        data = bytearray()
        for part in image['parts']:
            chunk = safe_path(root, part['path']).read_bytes()
            if len(chunk) != part['bytes'] or blob_sha(chunk) != part['sha']:
                raise ValueError('Part hash mismatch: '+part['path'])
            data.extend(chunk)
        if (len(data) != image['bytes'] or hashlib.sha256(data).hexdigest() != image['sha256']
                or blob_sha(data) != image['sha']):
            raise ValueError('Original hash mismatch: '+image['path'])
        out = safe_path(root, image['path']); out.parent.mkdir(parents=True, exist_ok=True)
        tmp = out.with_name(out.name+'.restore-tmp')
        with tmp.open('wb') as f:
            f.write(data); f.flush(); os.fsync(f.fileno())
        os.replace(tmp,out)
        fd=os.open(out.parent,os.O_RDONLY); os.fsync(fd); os.close(fd)
    return len(manifest['images'])

if __name__ == '__main__':
    p=argparse.ArgumentParser(); p.add_argument('manifest',type=Path)
    p.add_argument('--repo-root',type=Path,required=True); a=p.parse_args()
    print(json.dumps({'restored':restore(json.loads(a.manifest.read_text()),a.repo_root)}))

