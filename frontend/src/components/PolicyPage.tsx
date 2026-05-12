import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs.tsx"

export default function PolicyPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-white">
      {/* Top Navigation Bar */}
      <div className="h-16 border-b border-gray-100">
        <div className="mx-auto max-w-7xl h-full px-6 lg:px-8">
          <div className="flex items-center justify-between h-full">
            <div className="text-xl font-bold text-[#2973B2]">
              Chinese Idiom Learning System
            </div>
            <button
              onClick={() => navigate('/app')}
              className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-[#2973B2] rounded-full hover:bg-[#48A6A7] transition-colors"
            >
              Get Started
            </button>
          </div>
        </div>
      </div>

      <div className="container mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-center text-gray-900 mb-8">Project Legal Policies</h1>

        <Tabs defaultValue="privacy" className="w-full max-w-4xl mx-auto">
          <TabsList className="grid w-full grid-cols-3 mb-8">
            <TabsTrigger value="privacy">Privacy Policy</TabsTrigger>
            <TabsTrigger value="terms">Terms & Conditions</TabsTrigger>
            <TabsTrigger value="refund">Refund Policy</TabsTrigger>
          </TabsList>

          <div className="bg-white p-6 sm:p-8 rounded-lg shadow-md">
            <TabsContent value="privacy" className="space-y-6">
              <h2 className="text-2xl font-semibold text-gray-800">Privacy Policy</h2>
              <p className="text-gray-600">Last Updated: {new Date().toLocaleDateString()}</p>

              <div className="space-y-4 text-gray-700">
                <section>
                  <h3 className="text-xl font-medium text-gray-800 mb-2">1. Introduction</h3>
                  <p>
                    In this project, we respect your privacy and are committed to protecting your personal data. This Privacy
                    Policy explains how we collect, use, disclose, and safeguard your information when you visit our
                    website or use our services.
                  </p>
                </section>

                <section>
                  <h3 className="text-xl font-medium text-gray-800 mb-2">2. Information We Collect</h3>
                  <p>We may collect personal identification information, including but not limited to:</p>
                  <ul className="list-disc pl-6 mt-2 space-y-1">
                    <li>Name and email address</li>
                    <li>Billing information and transaction data</li>
                    <li>Usage data and preferences</li>
                    <li>Device information and IP address</li>
                  </ul>
                </section>

                <section>
                  <h3 className="text-xl font-medium text-gray-800 mb-2">3. How We Use Your Information</h3>
                  <p>We use the information we collect for various purposes, including:</p>
                  <ul className="list-disc pl-6 mt-2 space-y-1">
                    <li>Providing and maintaining our services</li>
                    <li>Processing transactions and sending related information</li>
                    <li>Responding to inquiries and offering customer support</li>
                    <li>Improving our website and services</li>
                  </ul>
                </section>

                <section>
                  <h3 className="text-xl font-medium text-gray-800 mb-2">4. Cookies and Tracking Technologies</h3>
                  <p>
                    We use cookies and similar tracking technologies to track activity on our website and hold certain
                    information. You can instruct your browser to refuse all cookies or to indicate when a cookie is
                    being sent.
                  </p>
                </section>

                <section>
                  <h3 className="text-xl font-medium text-gray-800 mb-2">5. Third-Party Disclosure</h3>
                  <p>
                    We do not sell, trade, or otherwise transfer your personal information to outside parties unless we
                    provide users with advance notice. This does not include website hosting partners and other parties
                    who assist us in operating our website, conducting our business, or serving our users.
                  </p>
                </section>

                <section>
                  <h3 className="text-xl font-medium text-gray-800 mb-2">6. Your Data Protection Rights</h3>
                  <p>
                    Depending on your location, you may have certain rights regarding your personal information, such as
                    the right to access, correct, or delete your personal data.
                  </p>
                </section>

                <section>
                  <h3 className="text-xl font-medium text-gray-800 mb-2">7. Contact Us</h3>
                  <p>
                    If you have any questions about this Privacy Policy, please open an issue in the project repository.
                  </p>
                </section>
              </div>
            </TabsContent>

            <TabsContent value="terms" className="space-y-6">
              <h2 className="text-2xl font-semibold text-gray-800">Terms and Conditions</h2>
              <p className="text-gray-600">Last Updated: {new Date().toLocaleDateString()}</p>

              <div className="space-y-4 text-gray-700">
                <section>
                  <h3 className="text-xl font-medium text-gray-800 mb-2">1. Payment Processing</h3>
                  <p>
                    Our order process is conducted by our online reseller Paddle.com. Paddle.com is the Merchant of Record for all our orders. 
                    Paddle provides all customer service inquiries and handles returns.
                  </p>
                </section>

                <section>
                  <h3 className="text-xl font-medium text-gray-800 mb-2">2. Subscription Terms</h3>
                  <p>
                    When purchasing a subscription, you acknowledge that:
                  </p>
                  <ul className="list-disc pl-6 mt-2 space-y-1">
                    <li>Your subscription will automatically renew unless cancelled</li>
                    <li>You will be charged through Paddle.com</li>
                    <li>Subscription fees may change with notice</li>
                    <li>You can cancel your subscription at any time through your account settings</li>
                  </ul>
                </section>

                <section>
                  <h3 className="text-xl font-medium text-gray-800 mb-2">3. User Accounts</h3>
                  <p>
                    When you create an account with us, you must provide accurate, complete, and current information.
                    You are responsible for safeguarding the password and for all activities that occur under your
                    account.
                  </p>
                </section>

                <section>
                  <h3 className="text-xl font-medium text-gray-800 mb-2">4. Intellectual Property</h3>
                  <p>
                    Unless otherwise stated, the code and project materials are distributed under the repository license,
                    and third-party data attributions are described in the project documentation.
                  </p>
                </section>

                <section>
                  <h3 className="text-xl font-medium text-gray-800 mb-2">5. Limitation of Liability</h3>
                  <p>
                    The project maintainers, contributors, and related parties shall not be liable for
                    any indirect, incidental, special, consequential, or punitive damages resulting from your access to
                    or use of, or inability to access or use, the services.
                  </p>
                </section>

                <section>
                  <h3 className="text-xl font-medium text-gray-800 mb-2">6. Contact Information</h3>
                  <p>
                    Questions about the Terms should be raised through the project's issue tracker.
                  </p>
                </section>
              </div>
            </TabsContent>

            <TabsContent value="refund" className="space-y-6">
              <h2 className="text-2xl font-semibold text-gray-800">Refund Policy</h2>
              <p className="text-gray-600">Last Updated: {new Date().toLocaleDateString()}</p>

              <div className="space-y-4 text-gray-700">
                <section>
                  <h3 className="text-xl font-medium text-gray-800 mb-2">1. 30-Day Money Back Guarantee</h3>
                  <p>
                    We offer a 30-day money-back guarantee for all our subscriptions. If you're not satisfied with our service, 
                    you can request a full refund within 30 days of your purchase.
                  </p>
                </section>

                <section>
                  <h3 className="text-xl font-medium text-gray-800 mb-2">2. Refund Process</h3>
                  <p>
                    To request a refund:
                  </p>
                  <ul className="list-disc pl-6 mt-2 space-y-1">
                    <li>Contact the project maintainer through the issue tracker or your deployed service channel</li>
                    <li>Contact Paddle.com support directly</li>
                    <li>Refunds are typically processed within 5-7 business days</li>
                    <li>Refunds will be issued to the original payment method</li>
                  </ul>
                </section>

                <section>
                  <h3 className="text-xl font-medium text-gray-800 mb-2">3. Non-Refundable Items</h3>
                  <p>
                    The following are not eligible for refunds:
                  </p>
                  <ul className="list-disc pl-6 mt-2 space-y-1">
                    <li>Subscriptions after the 30-day period has expired</li>
                    <li>Services that have been fully delivered</li>
                    <li>Cases of account abuse or terms violations</li>
                  </ul>
                </section>

                <section>
                  <h3 className="text-xl font-medium text-gray-800 mb-2">4. Contact Information</h3>
                  <p>
                    For any questions about our refund policy or to request a refund, please contact:
                  </p>
                  <ul className="list-none mt-2 space-y-1">
                    <li>Contact: Project issue tracker or your deployed service support channel</li>
                    <li>Response Time: Within 24 hours</li>
                    <li>Payment Processor: Paddle.com</li>
                  </ul>
                </section>
              </div>
            </TabsContent>
          </div>
        </Tabs>

        <div className="text-center mt-8 text-sm text-gray-500">
          <p>© {new Date().getFullYear()} Chinese Idiom Learning System.</p>
        </div>
      </div>
    </div>
  );
} 