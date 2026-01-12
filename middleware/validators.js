// Request Validators
export const validateRegistration = (req, res, next) => {
  const { name, email, password } = req.body
  const errors = []

  if (!name || name.trim().length < 2) {
    errors.push("Name must be at least 2 characters")
  }

  if (!email || !isValidEmail(email)) {
    errors.push("Please provide a valid email address")
  }

  if (!password || password.length < 6) {
    errors.push("Password must be at least 6 characters")
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors,
    })
  }

  next()
}

export const validateLogin = (req, res, next) => {
  const { email, password } = req.body
  const errors = []

  if (!email || !isValidEmail(email)) {
    errors.push("Please provide a valid email address")
  }

  if (!password) {
    errors.push("Password is required")
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors,
    })
  }

  next()
}

export const validateHealthAssessment = (req, res, next) => {
  const requiredFields = [
    "leafColor",
    "leafTexture",
    "spotsOrPests",
    "stemCondition",
    "growthPattern",
    "soilCondition",
    "wateringFrequency",
  ]

  const missingFields = requiredFields.filter((field) => !req.body[field])

  if (missingFields.length > 0) {
    return res.status(400).json({
      success: false,
      message: "Missing required fields",
      errors: missingFields.map((f) => `${f} is required`),
    })
  }

  next()
}

// Helper function
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}
