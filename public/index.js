
$(document).ready(function() {

  var apiPort = prompt("Enter port number: ");

  $.getJSON(`http://localhost:${apiPort}/getNodePort`, function(port) {
      $("#port-number").text(port);
  });

  $.getJSON(`http://localhost:${apiPort}/getPeers`, function(peers) {
      $("#peer-number").text(peers.length);
  });

  $.getJSON(`http://localhost:${apiPort}/getDifficulty`, function(difficulty) {
      $("#difficulty-number").text(difficulty);
  });

 
  $("#get-block").click(function() {
    $.getJSON(`http://localhost:${apiPort}/getDifficulty`, function(difficulty) {
      $("#difficulty-number").text(difficulty);
    });

    // code to get one block
    $.getJSON(`http://localhost:${apiPort}/getBlock`, function(block) {
        $("#block-cards").empty(); 
        var card = $('<div class="card border-0 mb-3">');
        var cardHeader = $('<div class="card-header">').text("Block " + block.index);
        card.append(cardHeader);
        var table = $('<table class="table table-bordered text-center table-responsive">');
        table.append('<thead><tr><th>Timestamp</th><th>Data</th><th>Hash</th><th>PreHash</th><th>Difficulty</th><th>Nonce</th></tr></thead>');
        var tbody = $('<tbody>');
        tbody.append(`<tr><td>${block.timestamp}</td><td>${block.data}</td><td>${block.hash}</td><td>${block.preHash}</td><td>${block.diff}</td><td>${block.nonce}</td></tr>`);
        table.append(tbody);
        card.append(table);
        $("#block-cards").append(card);
    });

  });

  $("#get-blockchain").click(function() {
    $.getJSON(`http://localhost:${apiPort}/getDifficulty`, function(difficulty) {
      $("#difficulty-number").text(difficulty);
    });

    // code to get one block
    $.getJSON(`http://localhost:${apiPort}/getBlocks`, function(blocks) {
        $("#block-cards").empty(); 
        $.each(blocks, function(index, block) {
          // create a div element for the block
            var card = $('<div class="card border-0 mb-3 block">');
            var cardHeader = $('<div class="card-header">').text("Block " + block.index);
            card.append(cardHeader);
            var table = $('<table class="table table-bordered text-center">');
            table.append('<thead><tr><th>Timestamp</th><th>Data</th><th>Hash</th><th>PreHash</th><th>Difficulty</th><th>Nonce</th></tr></thead>');
            var tbody = $('<tbody>');
            tbody.append(`<tr><td>${block.timestamp}</td><td>${block.data}</td><td>${block.hash}</td><td>${block.preHash}</td><td>${block.diff}</td><td>${block.nonce}</td></tr>`);
            table.append(tbody);
            card.append(table);
            $("#block-cards").append(card);

        });
    });

  });

  $("#mine-block").click(function() {
    $.getJSON(`http://localhost:${apiPort}/getDifficulty`, function(difficulty) {
      $("#difficulty-number").text(difficulty);
    });

    // code to mine a block
    $.getJSON(`http://localhost:${apiPort}/mineBlock`, function(response) {
       alert(response);
    });


  });

});
