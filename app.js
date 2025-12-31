var createError = require('http-errors');
var express = require('express');
var path = require('path');
var blockchain = require('./blockchain.js');
var { Block } = require('./block.js');
const http = require('http');
var p2p = require('./p2p.js');
const prompt = require('prompt');
const fs = require('fs');
const { Worker } = require('worker_threads');
const os = require('os');
var cors = require('cors');


const LOCALHOST = "127.0.0.1";
const workers = [];

var corsOptions = {
  origin: 'http://localhost:2000',
  optionsSuccessStatus: 200 
}

const initHttpServer = (myHttpPort) => {
  var app = express();

  if(global.useThreads === "yes") {
    // create workers for mining 
    for(let i = 0; i < os.cpus().length; i++) {
        const worker = new Worker("./worker.js", { workerData : i });
        workers.push(worker);
    }
  }

  console.log(workers.length);

  // user CORS
  app.use(cors());

  app.use(express.json());
  //app.use(logger);

  // USER HTTP API
  // Blockchain API Endpoints
  //
  // this gets the blockchain
  app.get('/get/blocks', (req, res) => {
      res.json(blockchain.obtainBlockchain());
  });

  // gets the latest block
  app.get('/get/block', (req, res) => {
      res.json(blockchain.obtainLatestBlock());
  });

  app.get('/get/difficulty', (req, res) => {
      res.json(blockchain.diff);
  });

  // get addresses (P2P ports) of peers that are connected to this node
  app.get('/get/peers', (req, res) => {
      res.json(p2p.getNodes());
  });

  // get number of peers connected to this node
  app.get('/get/node/port', (req, res) => {
    res.json(global.nodePort);
  });

  
  // adds a new block 
  app.get('/mine/block', (req, res) => {

      // threads are not used
      if(workers.length === 0) {
          // if failed
          if(!blockchain.mineBlock()) {
            res.json("Block mining failed");
            return;
          }

          console.log("block succesfully mined");
          // first send the response to client
          res.json("Block succesfully mined");
          // then broadcast your blockchain to others
          p2p.broadcast(p2p.responseFullBC());
          return;
      }

      var latest = blockchain.obtainLatestBlock();
      // generate random data
      var data = (Math.random()).toString(20).substring(5);

      // check if genesis
      if(latest === undefined) {
        // if genesis set index and preHash to 0 too
        var newBlock = new Block(0, 0, data,
                             0, 0, blockchain.diff, 0);

      } else {
        // index, time, data, hash, preHash, diff, nonce  
        // all the zeroed values will be replaced 
        var newBlock = new Block(latest.index+1, 0, data,
                               0, latest.hash, blockchain.diff, 0);
      }
      var done = false;

      var startTime = new Date().getTime();

      workers.forEach((worker, index) => {

          // listen for answers (return the completed block with calculated hash)
          worker.on('message', (recieved) => {

              if(!done) {
                  done = true;
                  // send signal to workers to stop processing
                  for(let i = 0; i < workers.length; i++) {
                      workers[i].postMessage({newBlock: newBlock, running: false});
                  }

                  console.log("=========================================");
                  console.log("Recieve calculated hash");
                  const currentTime = new Date().getTime();

                  // if more than a minute has passed between block calculations
                  if((currentTime - startTime) > 60000 ) {
                    console.log("Time check failed");
                    res.json("Block was not mined in 1 minute.");
                    return;
                  }

                  // then we add it into blockchain if it passes all the chains
                  if(blockchain.addNewBlock(recieved)) {
                    console.log("New block added");
                    //console.log(recieved);
                    // if the block is added we adjust the difficulty
                    blockchain.adjustDifficulty(currentTime-startTime);
                  } else {
                    res.json("Block was not mined in 1 minute.");
                    return;
                  }

                  // send the mined block to other nodes
                  // first send the response to client
                  res.json("Block succesfuly mined");
                  // then broadcast your blockchain to others
                  p2p.broadcast(p2p.responseFullBC());

              }
          });
    
          // send data to workers
          worker.postMessage({newBlock: newBlock, running: true});

      });
  });

  // handle 404
  app.use(function(req, res) {
    res.status(404);
    res.json("Invalid request.");
  });

  // handle 500
  app.use(function(req, res) {
    res.status(500);
    res.json("Server error.");
  });

  app.listen(myHttpPort, LOCALHOST, () => {
      console.log('Listening http on port: ' + myHttpPort);
  });

};

// we prompt the user to specify the port for P2P and HTTP API Server
prompt.start();

prompt.get(['httpPort', 'p2pPort', 'useThreads'], function (err, result) {
    if (err) { return onErr(err); }
    
    // we set the global variables here
    global.nodePort = parseInt(result.p2pPort);
    global.apiPort = parseInt(result.httpPort);
    global.useThreads = result.useThreads;
    
    initHttpServer(result.httpPort);
    p2p.initP2PServer(result.p2pPort);
});

function onErr(err) {
    console.log(err);
    return 1;
}

