const http = require('http');
//const p2p = require('./p2p.js');
const express = require('express');

const LOCALHOST = "127.0.0.1";
const PORT = 8000;
const PEER_LIST = -2;
const INFO = -1;

// stores P2P Server ports pairs of all nodes on the network
let nodes = [];

// print all active nodes
const printNodes = () => {
  console.log("Active nodes in the network:", nodes);
}

// function that sends the whole array of stored nodes to each and every node in the array
// with a POST request and a crafted message
const sendNodes = () => {
  const allNodes = JSON.stringify({host: PORT, type: PEER_LIST, data: nodes });
  // localhost is default host and / is default path
  var options = {
        // this is set in the loop
        host: LOCALHOST,
        port: -1,
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Content-Length": Buffer.byteLength(allNodes)
        }
  };

  // loop through all the nodes sending a post request to each
  for(let i = 0; i < nodes.length; i++) {
    // set the port
    options.port = nodes[i];

    // prepare the request
    var req = http.request(options);

    // send it out
    req.write(allNodes);

    req.on('error', (e) => {
      if(e.port !== undefined) {
        console.log(e);
        console.log(`A node with P2P port ${e.port} left the network.`);
        console.log("Removing port from active nodes.");
        nodes.splice(nodes.indexOf(e.port), 1);
      }
    });

    // if it's the last request we end the sending process
    if(i === nodes.length -1) {
      req.end();
    }
  }
};

const app = express();

const tracker = http.createServer(app);

// listen 
tracker.listen(PORT, LOCALHOST, () => {
  console.log(`listening on localhost:${PORT}`);
  // prints all active nodes every 5 seconds
  setInterval(printNodes, 10000);
});

// parse json
app.use(express.json());

// adds a port
app.get('/addPeer/:port', function(req, res) {
  res.setHeader('Content-Type', 'application/json');
  var port = parseInt(req.params.port);

  // check if it exists
  if (nodes.indexOf(port) === -1) { 
    nodes.push(port);
    // write that it was succesfuly added
      res.json({
        host: PORT,
        type: INFO,
        data: "Node succesfully added."
      });
    console.log(`A new node with P2P port ${port} is on the network.`);
  } 
  else {
    // write that it exists and end
    res.json({
      host: PORT,
      type: INFO,
      data: "Node already exists."
    });
  }
    // end the response
  res.end();

  // send out all the nodes (happens in a new POST request)
  sendNodes();

});

// remove a port
app.get('/removePeer/:port', function(req, res) {
  res.setHeader('Content-Type', 'application/json');
  var port = parseInt(req.params.port);
  console.log(port);

  // check if it exists
  if (nodes.indexOf(port) === -1) { 
    res.status(404).json({
      host: PORT,
      type: INFO,
      data: "Error: Node doesn't exist."
    });
  } else {
    // remove node
    nodes.splice(nodes.indexOf(port), 1);
    res.json({
      host: PORT,
      type: INFO,
      data: "Node succesfully delete."
    });

    console.log(`A node with P2P port ${port} left the network.`);

    // end the response
    res.end();

    // send out all the nodes (happens in a new POST request)
    sendNodes();
  }
});

// gets peer list
// auxiliary function
app.get('/getPeers', function(req, res) {
  res.json({host: PORT, type: PEER_LIST, data: nodes});
});

// handle 404
app.use(function(req, res) {
  res.status(404);
  res.json({host: PORT, type: INFO, data: "Invalid request to tracker."});
});

// handle 500
app.use(function(req, res) {
  res.status(500);
  res.json({host: PORT, type: INFO, data: "Internal server error."});
});

