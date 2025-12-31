const { parentPort, workerData } = require('worker_threads');
const SHA256 = require("crypto-js/sha256");

parentPort.on("message", (data) => {

    var newBlock = data.newBlock;
    var nonce = 0;
    var hash_diff = '0'.repeat(newBlock.diff);

    while(data.running) {

      var timestamp = new Date();
      var hash = SHA256(newBlock.index + timestamp + newBlock.data + 
                        newBlock.preHash + newBlock.diff + nonce).toString(); 

      // the hash is correct
      if(hash.substr(0, newBlock.diff) === hash_diff) {

        // set the missing data in newBlock and send it back
        newBlock.timestamp = timestamp;
        newBlock.hash = hash;
        newBlock.nonce = nonce;

        parentPort.postMessage(newBlock);
        break;

      } else nonce++;
    }
    console.log("stoping thread", workerData);

});
