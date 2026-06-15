// Helper for customer auth across pages

export const getCustomerUser = () => {
  try { return JSON.parse(localStorage.getItem('customerUser') || 'null'); }
  catch { return null; }
};

export const getCustomerToken = () => localStorage.getItem('customerToken') || '';

export const isCustomerLoggedIn = () => !!getCustomerToken() && !!getCustomerUser();

export const logoutCustomer = () => {
  localStorage.removeItem('customerToken');
  localStorage.removeItem('customerUser');
};
