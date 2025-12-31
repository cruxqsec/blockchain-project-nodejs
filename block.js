const SHA256 = require("crypto-js/sha256");

class Block{

    constructor(index, timestamp, data, hash, preHash, diff, nonce) {
        this.index = index;
        this.timestamp = timestamp;
        this.data = data;
        this.hash = hash;
        this.preHash = preHash;
        this.diff = diff;
        this.nonce = nonce;
    }
}

// same function, used in blockchain.js  where we don't create Block objects
// but we still pass blocks and need to compute the hash
const computeHash = (block) => {
      return SHA256(block.index + block.timestamp + block.data + block.preHash + block.diff + block.nonce).toString();
}

module.exports = { Block, computeHash };
