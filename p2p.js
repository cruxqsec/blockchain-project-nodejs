const block = require("./block.js");
const blockchain = require("./blockchain.js");
const express = require('express');
const http = require('http');
const net = require('net');
const Path = require('path')  
const Fs = require('fs')

/*

All nodes communicate through a HTTP server. They send messages
within a body of a POST request. There is also a tracker server/node
that tracks active nodes on the network. Communication with the tracker
is done through it's API which exclusively uses GET requests.


This is how all Message look like (sent in JSON Form)
{
    'host': int(nodePort/trackerPort)
    'type': int(message type)
    'data': any(blockchain/info/peer data)
}
*/

// hold the p2p ports of other nodes
var nodes = [];

const LOCALHOST = "127.0.0.1";

// message types
const PEER_LIST = -2;
const INFO = -1;
const QUERY_LATEST = 0;
const QUERY_ALL = 1;
const RESPONSE_BLOCKCHAIN = 2;

// print all active nodes
const printNodes = () => {
  console.log("Active nodes in the network:", nodes);
}

const initP2PServer = (p2pPort) => {
  const app = express();
  const server = http.createServer(app);

  // parse json
  app.use(express.json());

  // nodes communicate through POST request with path /
  app.post('/', function(req, res) {
    // we parse the data and determine the response
    // ! Don't know why the req.body is already parsed... ! //
    // get the host so we know where to send POST
    let resPort = parseInt(req.body.host)
    parseData(JSON.stringify(req.body), resPort);
  });

  // auxiliary function
  app.get('/getApiPort', function(req, res) {
    res.json({host: global.nodePort, type: INFO, data: global.apiPort});
  });

  // handle 404
  app.use(function(req, res) {
    res.status(404);
    res.json({host: global.nodePort, type: INFO, data: "Invalid node request."});
  });

  // handle 500
  app.use(function(req, res) {
    res.status(500);
    res.json({host: global.nodePort, type: INFO, data: "Internal node error."});
  });

  server.listen(p2pPort, LOCALHOST, () => {
    console.log('listening http server for p2p on port: ' + p2pPort);

    // connect to tracker and get nodes on the network
    connectToTracker(p2pPort);

  });

};


const getNodes = () => nodes;

const JSONToObject = (data) => {
  try{
    return JSON.parse(data);
  } catch(e) {
    console.log(e);
    return null;
  }
};

// we send out our port and we should recieve a POST request with active nodes
const connectToTracker = (p2pPort) => {
  sendTracker(`/addPeer/${p2pPort}`, (data) => {
    // here we recieve the info if the tracker successfuly added our node
    parseData(data, null);
  });
};

// http get request wrapper function
const sendTracker = (path, callback) => {
  http.get(`http://127.0.0.1:8000${path}`, (res) => {
    const { statusCode } = res;
    const contentType = res.headers['content-type'];

    let error;
    if (statusCode !== 200) {
      error = new Error('Request Failed.\n' +
                        `Status Code: ${statusCode}`);
    } else if (!/^application\/json/.test(contentType)) {
      error = new Error('Invalid content-type.\n' +
                        `Expected application/json but received ${contentType}`);
    }
    if (error) {
      console.error(error.message);
      // Consume response data to free up memory
      res.resume();
      return;
    }

    res.setEncoding('utf8');
    let rawData = '';
    res.on('data', (chunk) => { rawData += chunk; });
    res.on('end', () => {
      try {
        return callback(rawData);
      } catch (e) {
        console.error(e.message);
      }
    });
  }).on('error', (e) => {
    console.error(`Got error: ${e.message}`);
  });
}

// adds a new node to the list and sends a query to recieve the latest block
const initConnection = (node) => {
  nodes.push(node);
  send(node, queryFullBC());
}

// wrapper function that sends a POST request to a node
const send = (nodePort, message) => {
  message = JSON.stringify(message);
  var options = {
        host: LOCALHOST,
        port: nodePort,
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Content-Length": Buffer.byteLength(message)
        }
  };

  // prepare the request
  var req = http.request(options);

  // send it out
  req.write(message);

  req.on('error', (e) => {
    if(e.port !== undefined) {
      console.log(`An error occured with node ${e.port}. Removing from active nodes.`);
      nodes.splice(nodes.indexOf(e.port), 1);
    }
  });

  req.end();
}

// function that determines what to do with messages from other nodes
const parseData = (data, node) => {
    // when we recieve data from another node we convert it to an Object
    const message = JSONToObject(data);
    if (message === null) {
        console.log('could not parse received JSON message: ' + data);
        return;
    }

    // then we parse it and determine the response
    switch (message.type) {
        // info message
        case INFO:
            console.log(message.data);
            break;

        // adds the new nodes from the updated list of nodes and sends an init connection
        case PEER_LIST:
            message.data.forEach((n) => {
              // if node is not in the list and it's not
              if(nodes.indexOf(n) === -1 && n !== global.nodePort) {
                initConnection(n);
              }
            });
            break;

        // sends out the whole blockchain of the node
        case QUERY_ALL:
            send(node, responseFullBC());
            break;

        // reads the blockchain and determines what to do with it
        case RESPONSE_BLOCKCHAIN:
            const receivedBlocks = JSONToObject(message.data);
            
            if (receivedBlocks[0] === null) {
                console.log('no blocks recieved');
                console.log(receivedBlocks);
                break;
            }
            handleBlockchainResponse(receivedBlocks);
            break;
          
    }
};

const handleBlockchainResponse = (recievedBlockchain) => {
    console.log("Recieved blockchain");
    // if no blockchain was recieved
    if (recievedBlockchain.length === 0) {
        console.log('Received block chain of size of 0. Discarding');
        return;
    }
    // we have to convert the string timestamp back to timestamp
    for(let i = 0; i < recievedBlockchain.length; i++) {
      recievedBlockchain[i].timestamp = new Date(recievedBlockchain[i].timestamp);
    }

    // we check if the blockchain is newer (has bigger cumulaticve difficulty)
    if(blockchain.isNewer(recievedBlockchain)) {
      blockchain.chain = recievedBlockchain;
      console.log("Blockchain is newer. Updating");
    }
};

const broadcast = (message) => nodes.forEach((node) => send(node, message));

const queryFullBC = () => ({'host': global.nodePort, 'type': QUERY_ALL, 'data': null});

const responseFullBC = () => ({
    'host': global.nodePort,
    'type': RESPONSE_BLOCKCHAIN, 
    'data': JSON.stringify(blockchain.obtainBlockchain())
});

// catch when we close the with CTRL+C
process.on('SIGINT', function() {
  console.log("Closing down the node. Cleaning up and sending info to tracker.");
  http.get(`http://localhost:8000/removePeer/${global.nodePort}`, (data)=> {
    child_process.execSync("sleep 5");
    console.log("Exiting.");
    process.exit(0);
  });

});

module.exports = {sendTracker, broadcast, responseFullBC, initP2PServer, getNodes, JSONToObject, INFO, PEER_LIST};
