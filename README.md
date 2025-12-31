# Blockchain in Node.js (09.03.2022)

## Description
This project is a simple implementation of a blockchain in JavaScript with Node.js. 
It demonstrates the core concepts of a blockchain, including:

*   **Blocks:** The fundamental building blocks of the chain, containing data, a timestamp, a hash, and the hash of the previous block.
*   **Blockchain:** A chain of blocks, secured using cryptography.
*   **Proof-of-Work:** A simple proof-of-work algorithm is used to mine new blocks. The difficulty of the mining process is adjusted based on the time it takes to find a new block.
*   **Peer-to-Peer Networking:** The blockchain nodes communicate with each other over a peer-to-peer network. They can discover other nodes, share their blockchains, and keep their chains in sync with the rest of the network.
*   **HTTP API:** A simple HTTP API allows users to interact with the blockchain, for example, to view the blocks, mine new blocks, and see the connected peers.
*   **Multithreaded Mining:** The project supports multithreaded mining to speed up the block mining process.

### How to Install and Run

1.  **Install Dependencies:**
    ```bash
    npm install
    ```

2.  **Run the Tracker:**
    The project requires a tracker server to be running to discover other nodes on the network. The tracker server runs on port 8000.
    ```bash
    node tracker.js
    ```

3.  **Run a Blockchain Node:**
    Open a new terminal and run the following command to start a new blockchain node. You will be prompted to enter the HTTP and P2P ports, and whether to use multithreading for mining.

    ```bash
    node app.js
    ```

### How to Use

Once the blockchain node is running, you can interact with it using the HTTP API or the web interface.

**HTTP API Endpoints:**

*   `GET /get/blocks`: Get the entire blockchain.
*   `GET /get/block`: Get the latest block.
*   `GET /get/difficulty`: Get the current difficulty.
*   `GET /get/peers`: Get the list of connected peers.
*   `GET /get/node/port`: Get the P2P port of the node.
*   `GET /mine/block`: Mine a new block.

