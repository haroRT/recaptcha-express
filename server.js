import express from 'express';
import bodyParser from 'body-parser';
import { RecaptchaEnterpriseServiceClient } from '@google-cloud/recaptcha-enterprise';

const app = express();
app.use(bodyParser.json());

// Thay bằng Project ID và Site Key thật
const PROJECT_ID = process.env.PROJECT_ID;
const SITE_KEY = process.env.SITE_KEY;
const GOOGLE_CREDENTIALS = process.env.GOOGLE_APPLICATION_CREDENTIALS;

// Tạo client để gọi Google API
const client = new RecaptchaEnterpriseServiceClient({
    keyFilename: GOOGLE_CREDENTIALS,
  });ç

app.post('/verify-recaptcha', async (req, res) => {
  const token = req.body.token;
  if (!token) {
    return res.status(400).json({ success: false, message: 'Missing token' });
  }

  try {
    const projectPath = client.projectPath(PROJECT_ID);

    // Tạo request đánh giá rủi ro
    const [response] = await client.createAssessment({
      parent: projectPath,
      assessment: {
        event: {
          token: token,
          siteKey: SITE_KEY,
        },
      },
    });

    // Kiểm tra token hợp lệ
    if (!response.tokenProperties?.valid) {
      console.log('Invalid token:', response.tokenProperties?.invalidReason);
      return res.json({ success: false, reason: response.tokenProperties?.invalidReason });
    }

    // Lấy điểm rủi ro
    const score = response.riskAnalysis?.score ?? 0;
    console.log('reCAPTCHA score:', score);

    // Quyết định pass hay fail
    if (score >= 0.5) {
      res.json({ success: true, score });
    } else {
      res.json({ success: false, score, reason: 'low-score' });
    }

  } catch (error) {
    console.error('Error verifying reCAPTCHA:', error.message);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

const PORT = 3000;
app.listen(PORT, () => console.log(`✅ Server chạy tại http://localhost:${PORT}`));
