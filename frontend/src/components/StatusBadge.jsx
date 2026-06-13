export const StatusBadge = ({ status }) => {
  const map = {
    active: 'green', Active: 'green', paid: 'green', Paid: 'green',
    received: 'green', Received: 'green',
    pending: 'amber', Pending: 'amber', in_transit: 'amber',
    'In Transit': 'amber', on_leave: 'amber', 'On Leave': 'amber',
    overdue: 'red', Overdue: 'red', out_of_stock: 'red', cancelled: 'red',
    draft: 'gray', Draft: 'gray', inactive: 'gray', Low: 'amber',
  };
  return (
    <span className={`badge badge-${map[status] || 'gray'}`}>
      {String(status).replace('_', ' ')}
    </span>
  );
};