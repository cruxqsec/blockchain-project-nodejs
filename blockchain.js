const block=require("./block")
const SHA256 = require("crypto-js/sha256");
const { Worker } = require("worker_threads");


// interval popravka tezavnosti - vsakih 5 blokov
const diffAdjustInterval = 5;
// interval generiranja blokov - vsako sekundo lahko vstavimo nov blok
const blockGenerationInterval = 1000;
// time expected for generating new blocks
const timeExpected = diffAdjustInterval * blockGenerationInterval;


class Blockchain{

    constructor() {
        this.chain= [];
        this.diff = 0;
    }

    obtainLatestBlock(){
        if(this.chain.lenght === 0) {
          return null;
        }
        return this.chain[this.chain.length-1];
    }
    
    obtainLatestDifficulty() {
        return this.diff;
    }

    obtainBlockchain(){
        return this.chain;
    }

    checkChainValidity(blockchainToValidate){
        for(let i=1; i < blockchainToValidate.length; i++){
            if(!this.verifyNewBlock(blockchainToValidate[i],blockchainToValidate[i-1])){
                return false;
            }
        }
        return true;
    }

    calculateCumulDiff(blockchain) {
      var cumulDiff = 0
      for(let i = 0; i < blockchain.length; i++) {
        cumulDiff += Math.pow(2, blockchain[i].diff);
      }

      return cumulDiff;
    }

    isNewer(blockchain){

        if(this.checkChainValidity(blockchain) && (this.calculateCumulDiff(this.chain) < this.calculateCumulDiff(blockchain))){
            return true;
        }
        else {
            console.log("Chain invalid or cumulative difficulty too low.");
            return false
        }
    }

    checkBlockStructure(block) {
       return typeof block.index === 'number'
        && typeof block.hash === 'string'
        && typeof block.preHash === 'string'
        && typeof block.timestamp === 'object'
        && typeof block.diff === 'number'
        && typeof block.nonce === 'number';
    }

    verifyNewBlock(newBlock,prevBlock){
        if(prevBlock.index + 1  !== newBlock.index){
            console.log("index fail");
            return false;
        }
        if(prevBlock.hash !== newBlock.preHash){
            console.log("hash fail");
            return false;
        }
        if(newBlock.hash !== block.computeHash(newBlock)){
            console.log("test fail");
            return false;
        }
        return true;
    }

    mineBlock(){
      var nonce = 0;

      const latestBlock = this.obtainLatestBlock();

      // genesis
      if(latestBlock === undefined) {
          var index = 0;
          var preHash = 0;
      } else {
          var index = latestBlock.index + 1;
          var preHash = latestBlock.hash;
      }
      var diff = this.diff;
      var hash_diff = '0'.repeat(diff);

      // data is random
      var data = (Math.random()).toString(20).substring(5);
      var startTime = new Date().getTime();

      while(true) {

          //const timestamp = new Date().toISOString().replace(/T/, ' ').replace(/\..+/, '');
          const timestamp = new Date();

          var hash = SHA256(index + timestamp + data + preHash + diff + nonce).toString(); 

          // the hash is correct
          if(hash.substr(0,diff) === hash_diff) {

              var currentTime = new Date().getTime();
              var newBlock = new block.Block(index, timestamp, data, hash, preHash, diff, nonce);

              // it has to be mined in 1 min or less
              if((currentTime - startTime) > 60000 ) {
                  console.log("Not mined in 1 minute");
                  return false;
              }

              // then we add it into blockchain if it passes all the chains
              if(this.addNewBlock(newBlock)) {
                console.log("New block added");
                //console.log(newBlock);
                // if the block is added we adjust the difficulty
                this.adjustDifficulty(currentTime-startTime);
                return true;
              } else return false;
           } else nonce++;

        } // end of while loop 
      }

    addNewBlock(newBlock){
        const prevBlock = this.obtainLatestBlock()
        console.log("Checking block before adding to chain");

        // if first block
        if(prevBlock === undefined) {
          // we check if the index is 0 and prevHash is 0
          if(newBlock.index === 0 && newBlock.preHash === 0) {
            this.chain.push(newBlock);
            return true;
          }

          console.log("Error generating genesis block.");
          return false;
        }

        // check if the block is 1 minute less than 
        if(newBlock.timestamp.getTime() >= prevBlock.timestamp.getTime() + 60000) {
          console.log("New block is more than 1 minute from previous block.");
          return false;
        }
        // we verify the new block 
        if(!this.verifyNewBlock(newBlock, prevBlock)) {
          console.log("Verifiying failed.");
          return false;
        }

        console.log("Verifiying new block passed.");
        this.chain.push(newBlock);

        // then we check the whole blockchain
        if(!this.checkChainValidity(this.obtainBlockchain())){
          console.log("Chain validity failed.");
          return false;
        }
        
        return true;
    }
    
    adjustDifficulty(timeTaken){
      console.log("Time taken: ", timeTaken/1000, "seconds");
      console.log("Time expected: ", (timeExpected/2)/1000, "seconds");

      // we have to divide by 1000 because the time is in ms
      if(timeTaken < (timeExpected / 2)) {
        console.log("Increasing difficulty");
        this.diff += 1;
        return;
      }
      else if( timeTaken > (timeExpected * 2)) {
        console.log("Decreasing difficulty");
        this.diff -= 1;
        return;
      }
      else {
        console.log("Difficulty stays the same");
        this.diff;
        return;
      }
    }

}

// make a new blockchain
// starting diff=1
let blockchain = new Blockchain();

module.exports =  blockchain;
