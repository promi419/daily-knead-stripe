require('dotenv').config();
const express = require('express');
const cors = require('cors');
const Stripe = require('stripe');

const app = express();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

app.use(cors());
app.use(express.json());

// Health check route
app.get('/', (req, res) => {
  res.json({ status: 'The Daily Knead Stripe Backend is live' });
});

// POST /create-payment-intent
app.post('/create-payment-intent', async (req, res) => {
  try {
    const {
      amountCents,
      currency = 'usd',
      referenceCode,
      customerEmail,
      customerName,
      serviceName,
      duration,
      paymentMethodType
    } = req.body;

    if (!amountCents || amountCents < 50) {
      return res.status(400).json({ error: 'Invalid deposit amount.' });
    }

    const customer = await stripe.customers.create({
      email: customerEmail,
      name: customerName,
      metadata: {
        bookingRef: referenceCode || '',
        business: 'The Daily Knead'
      }
    });

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amountCents),
      currency,
      customer: customer.id,
      receipt_email: customerEmail,
      description: `The Daily Knead 25% Deposit — ${serviceName} (${duration}m) [${referenceCode}]`,
      automatic_payment_methods: {
        enabled: true
      },
      metadata: {
        referenceCode: referenceCode || '',
        serviceName: serviceName || '',
        duration: String(duration || ''),
        paymentMethodType: paymentMethodType || 'card'
      }
    });

    return res.status(200).json({
      paymentIntentId: paymentIntent.id,
      clientSecret: paymentIntent.client_secret,
      status: paymentIntent.status
    });
  } catch (err) {
    console.error('Stripe PaymentIntent Error:', err.message);
    return res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 4242;
app.listen(PORT, () => {
  console.log(`The Daily Knead Stripe API running on port ${PORT}`);
});
