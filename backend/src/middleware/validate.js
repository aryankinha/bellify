const validate = {
  // Validate registration input
  register: (req, res, next) => {
    const { name, email, password, confirmPassword } = req.body;
    const errors = [];

    if (!name || name.trim().length < 2) {
      errors.push('Name must be at least 2 characters');
    }

    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      errors.push('Please provide a valid email');
    }

    if (!password || password.length < 6) {
      errors.push('Password must be at least 6 characters');
    }

    if (password !== confirmPassword) {
      errors.push('Passwords do not match');
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors.join(', '),
      });
    }

    next();
  },

  // Validate OTP verification input
  verifyOtp: (req, res, next) => {
    const { email, otp } = req.body;

    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email',
      });
    }

    if (!otp || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid 6-digit verification code',
      });
    }

    next();
  },

  // Validate resend OTP input
  resendOtp: (req, res, next) => {
    const { email } = req.body;

    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email',
      });
    }

    next();
  },

  // Validate login input
  login: (req, res, next) => {
    const { email, password } = req.body;

    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email',
      });
    }

    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Password is required',
      });
    }

    next();
  },

  // Validate search query
  search: (req, res, next) => {
    const { q } = req.query;
    
    if (!q || q.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Search query must be at least 2 characters',
      });
    }
    
    next();
  },

  // Validate song request
  songRequest: (req, res, next) => {
    const { videoId, title, thumbnail, duration, channelTitle } = req.body;
    
    if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid video ID',
      });
    }
    
    if (!title || !thumbnail || !duration || !channelTitle) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields',
      });
    }
    
    next();
  },

  // Validate playlist creation
  createPlaylist: (req, res, next) => {
    const { name } = req.body;
    
    if (!name || name.trim().length < 1) {
      return res.status(400).json({
        success: false,
        message: 'Playlist name is required',
      });
    }
    
    next();
  },
};

module.exports = validate;
