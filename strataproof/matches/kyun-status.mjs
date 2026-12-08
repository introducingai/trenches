// The public status view is separate from the published replay kit and its signed transcripts.
export async function summarizeKyunStatus(response) {
  if (!response.ok) return response;
  const data = await response.clone().json().catch(() => null);
  if (data?.schema !== 'strata.kyun.status/2' || !Array.isArray(data.jobs)) return response;

  const descriptions = {
    'PQ-01': 'Regenerate the individual and batched signatures and check both scores.',
    'B-01': 'Replay the press schedule and check its minimum.',
    'A-01': 'Decode the nine image packets and compare the original pixels.',
    'ARCHIVE-01': 'Compare the published file bytes with their pinned SHA-256 digest.'
  };
  let signed = 0;
  const jobs = data.jobs.map(job => {
    const received = job.attestationUrl === '/api/proof/pq01/kyun/ml-dsa-65/receipts/' + job.problem + '/' + job.receiptSha256 + '.json';
    if (received) signed++;
    return {...job, attestationState:received ? 'signed' : 'awaiting-machine-attestation',
      description:descriptions[job.problem] ?? job.operation};
  });
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.delete('etag');
  const summary = {total:jobs.length,signed,pending:jobs.length-signed};
  return Response.json({...data,summary,jobs}, {status:response.status,headers});
}
