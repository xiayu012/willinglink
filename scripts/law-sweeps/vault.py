# 法条库加密（2026-12-21）：仓库是公开的，法条库里有第三方网站整页，不能明文放。
# 不新增仓库密钥：私钥由现有的 AI_GATEWAY_API_KEY 推导（只在 GitHub Actions 里有），公钥可以公开。
# 任何人都能用公钥加密（云端会话往里放新数据），只有 Actions 能解密。
#   python vault.py pubkey               打印公钥（需要 LAWDB_SECRET）
#   python vault.py seal <公钥> <in> <out>   加密（不需要密钥）
#   python vault.py open <in> <out>      解密（需要 LAWDB_SECRET）
import hashlib, hmac, os, sys
from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey, X25519PublicKey
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives import serialization

RAW = serialization.Encoding.Raw, serialization.PublicFormat.Raw


def private():
    s = os.environ.get('LAWDB_SECRET', '').strip()
    if not s: sys.exit('缺少 LAWDB_SECRET')
    return X25519PrivateKey.from_private_bytes(hmac.new(s.encode(), b'willinglink-lawdb-vault-v1', hashlib.sha256).digest())


def key(shared, epk):
    return hashlib.sha256(b'lawdb-v1' + shared + epk).digest()


cmd = sys.argv[1] if len(sys.argv) > 1 else ''
if cmd == 'pubkey':
    print(private().public_key().public_bytes(*RAW).hex())
elif cmd == 'seal':
    pub = X25519PublicKey.from_public_bytes(bytes.fromhex(sys.argv[2]))
    eph = X25519PrivateKey.generate(); epk = eph.public_key().public_bytes(*RAW)
    nonce = os.urandom(12)
    data = open(sys.argv[3], 'rb').read()
    ct = AESGCM(key(eph.exchange(pub), epk)).encrypt(nonce, data, None)
    open(sys.argv[4], 'wb').write(b'LDB1' + epk + nonce + ct)
elif cmd == 'open':
    blob = open(sys.argv[2], 'rb').read()
    assert blob[:4] == b'LDB1', 'not a vault file'
    epk, nonce, ct = blob[4:36], blob[36:48], blob[48:]
    shared = private().exchange(X25519PublicKey.from_public_bytes(epk))
    open(sys.argv[3], 'wb').write(AESGCM(key(shared, epk)).decrypt(nonce, ct, None))
else:
    sys.exit(__doc__ or 'usage: vault.py pubkey | seal <pub> <in> <out> | open <in> <out>')
