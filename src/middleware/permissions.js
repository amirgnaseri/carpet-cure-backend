// Middleware to check if user has specific permission
export const checkPermission = (permission) => {
  return (req, res, next) => {
    // Admin always has all permissions
    if (req.user.role === 'admin') {
      return next();
    }
    
    // Check if secretary has the specific permission
    if (req.user.role === 'secretary' && req.user.permissions[permission]) {
      return next();
    }
    
    return res.status(403).json({
      message: 'You do not have permission to perform this action',
    });
  };
};

// Middleware to check if user is admin or secretary
export const isAdminOrSecretary = (req, res, next) => {
  if (req.user.role === 'admin' || req.user.role === 'secretary') {
    return next();
  }
  
  return res.status(403).json({
    message: 'Access denied. Admin or Secretary role required.',
  });
};

// Middleware to check if user is admin only
export const isAdminOnly = (req, res, next) => {
  if (req.user.role === 'admin') {
    return next();
  }
  
  return res.status(403).json({
    message: 'Access denied. Admin role required.',
  });
};

export default {
  checkPermission,
  isAdminOrSecretary,
  isAdminOnly,
};
