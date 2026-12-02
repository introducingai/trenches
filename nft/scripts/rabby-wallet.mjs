const config = await (await fetch('/config')).json();
const {deployer,members,contracts} = config;
const key = 'strata-testnet-' + ethers.id(JSON.stringify(config));
const hashes = JSON.parse(localStorage.getItem(key) || '[]');
const names = ['FieldWitnesses','RecipePressV2','StrataTextPair','Open specimen'];
const button = document.querySelector('button');
const log = document.querySelector('#log');
document.querySelector('#roles').textContent = 'Robinhood testnet 46630 · Deployer ' + deployer + ' · Both witnesses required: ' + members.join(', ');
let rabby, provider, signer;
function announce(event) {
  if (event.detail?.info?.rdns === 'io.rabby') rabby = event.detail.provider;
}
window.addEventListener('eip6963:announceProvider',announce);
window.dispatchEvent(new Event('eip6963:requestProvider'));
button.disabled = false;
button.onclick = async () => {
  button.disabled = true;
  try {
    rabby ||= window.ethereum?.isRabby ? window.ethereum : null;
    if (!rabby) throw Error('Enable Rabby on this localhost page.');
    if (!signer) {
      await rabby.request({method:'eth_requestAccounts'});
      await rabby.request({method:'wallet_switchEthereumChain',params:[{chainId:'0xb626'}]});
      provider = new ethers.BrowserProvider(rabby);
      signer = await provider.getSigner(deployer);
    } else {
      if (Number(await rabby.request({method:'eth_chainId'})) !== 46630) throw Error('Select Robinhood testnet.');
      if ((await provider.getCode(config.registry)).toLowerCase() !== config.registryCode) throw Error('ERC-6551 registry mismatch.');
      const deployed = [];
      for (const [i,name] of names.entries()) {
        let request;
        if (i === 3) {
          const pair = new ethers.Contract(deployed[2],contracts.StrataTextPair.abi,signer);
          request = await pair.openCut.populateTransaction();
        } else {
          const {abi,bytecode} = contracts[name];
          const args = [ [members,2], [], [...config.args,deployed[1],deployed[0]] ][i];
          request = await new ethers.ContractFactory(abi,bytecode).getDeployTransaction(...args);
          if (ethers.dataLength(request.data) > 49152) throw Error('Init code too large');
        }
        if (!hashes[i]) {
          const tx = await signer.sendTransaction({...request,chainId:46630});
          hashes[i] = tx.hash;
          log.textContent += '\n' + name + ' ' + tx.hash;
          localStorage.setItem(key,JSON.stringify(hashes));
          await tx.wait();
          if (i < 3) {button.textContent = 'Review ' + names[i+1]; break;}
        }
        const tx = await provider.getTransaction(hashes[i]);
        const receipt = await provider.getTransactionReceipt(hashes[i]);
        if (!receipt) throw Error('Waiting for receipt. Click again after confirmation.');
        if (!tx || tx.from !== deployer || tx.chainId !== 46630n || tx.value !== 0n || tx.data !== request.data || (tx.to || null) !== (request.to || null) || receipt.status !== 1) throw Error('Saved transaction failed validation. Inspect its receipt.');
        if (i < 3) deployed.push(receipt.contractAddress);
        else {
          const pair = new ethers.Contract(deployed[2],contracts.StrataTextPair.abi,provider);
          log.textContent = JSON.stringify({chainId:46630,trench:deployed[2],resident:await pair.resident(),owner:await pair.ownerOf(1),deploymentTx:hashes[2],deploymentBlock:(await provider.getTransactionReceipt(hashes[2])).blockNumber,openingTx:hashes[3]},null,2);
          button.textContent = 'Deployment receipts verified';
          return;
        }
      }
    }
    if (button.textContent === 'Connect Rabby') button.textContent = hashes.length ? 'Resume deployment' : 'Review FieldWitnesses';
  } catch (error) { log.textContent += '\n' + error.message; }
  finally {button.disabled = button.textContent === 'Deployment receipts verified';}
};
