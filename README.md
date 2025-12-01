# Virtual Saree Try-On

A multi-customer virtual saree try-on application designed for sales professionals. Manage multiple customer sessions simultaneously on a single device, process virtual try-on requests, and share results via WhatsApp.

## Features

### Multi-Customer Session Management
- **Tab-based Interface**: Create separate workspaces for each customer
- **Session Persistence**: Images remain available when switching between tabs
- **Safe Session Closing**: Double confirmation required before closing sessions
- **Session Naming**: Custom names for easy customer identification

### Image Management
- **Model Images**: Upload 1-2 model images per session
- **Saree Images**: Upload multiple saree images for batch processing
- **Drag & Drop**: Intuitive file upload interface
- **Image Preview**: Visual confirmation of uploaded images

### Batch Processing
- **Automated Batch Creation**: Each saree + all model images = one batch
- **Progress Tracking**: Real-time processing status and progress bars
- **Sequential Processing**: Prevents API overload with controlled processing flow

### Results Showcase
- **Horizontal Scrolling**: Easy navigation through generated results
- **Selection System**: Choose single or multiple results for sharing
- **WhatsApp Sharing**: Direct sharing of results to customers
- **Download Options**: Save individual results locally

### User Authentication
- **Role-based Access**: Admin and regular user roles
- **Secure Authentication**: NextAuth.js with credential-based login
- **Session Management**: Protected routes and session handling

### Usage Analytics
- **Personal Dashboard**: View daily request counts and usage patterns
- **Hourly Breakdown**: Detailed activity tracking throughout the day
- **Admin Analytics**: Monitor all users' activity and system performance

### Admin Features
- **User Management**: View and manage all users
- **System Analytics**: Comprehensive usage statistics
- **Preset Prompts**: Configure generation prompts for different styles

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: SQLite with Prisma ORM
- **Authentication**: NextAuth.js
- **State Management**: Zustand
- **UI Components**: Headless UI, Lucide React
- **File Upload**: React Dropzone

## Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd virtual-saree-tryon
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   Create a `.env.local` file in the root directory with your configuration:
   ```env
   DATABASE_URL="file:./dev.db"
   NEXTAUTH_SECRET=your-secret-key-here-change-in-production
   NEXTAUTH_URL=http://localhost:3000
   OPENROUTER_API_KEY=your-openrouter-api-key-here
   ```

4. **Set up the database**
   ```bash
   # Generate Prisma client
   npx prisma generate

   # Run database migrations
   npx prisma migrate dev --name init

   # Seed with test data
   curl -X POST http://localhost:3000/api/setup
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

6. **Open your browser**
   Navigate to `http://localhost:3000`

### Test Accounts

After running the setup, you can log in with these test accounts:

- **Admin**: `admin@example.com` / `admin123`
- **User**: `user@example.com` / `user123`

## Usage

### For Sales Professionals

1. **Sign In**: Use your account credentials
2. **Create Session**: Click "New Session" and name it for your customer
3. **Upload Images**:
   - Add 1-2 model images (customer photos)
   - Add multiple saree images to try on
4. **Process**: Click "Start Virtual Try-On" to generate results
5. **Review Results**: Browse generated try-on images
6. **Share**: Select results and share via WhatsApp
7. **Manage Sessions**: Switch between customers or close completed sessions

### For Administrators

1. **Access Admin Dashboard**: Click "Admin Dashboard" from the header
2. **Monitor Usage**: View system-wide analytics and user activity
3. **Manage Users**: See all users and their activity levels
4. **Configure Prompts**: Set up preset prompts for different styles

## OpenRouter API Integration

The application integrates with OpenRouter using Google Gemini 3 Pro for virtual saree try-on analysis.

### Setup

1. **Get OpenRouter API credentials:**
   - Sign up at [OpenRouter.ai](https://openrouter.ai)
   - Get your API key from the dashboard

2. **Configure environment variables:**
   ```env
   OPENROUTER_API_KEY=your-openrouter-api-key-here
   ```

3. **Model Used:**
   - `google/gemini-3-pro-image-preview`
   - Supports vision capabilities for image analysis
   - Generates detailed descriptions of virtual try-on results

4. **Test the integration:**
   ```bash
   npm run test:openrouter
   ```

### Image Pairing Logic

The application uses flexible 1:1 image pairing:
- Upload any number of model images and saree images
- The system creates as many pairs as possible (limited by the smaller count)
- Generate button enabled as soon as at least one pair is available
- Each pair is processed individually for detailed analysis

### API Integration Details

The integration handles:
- ✅ Automatic image format conversion (File → base64)
- ✅ Vision-enabled analysis using Gemini 3 Pro
- ✅ Detailed saree try-on descriptions
- ✅ Error handling for API failures
- ✅ Rate limiting with delays between requests
- ✅ Progress tracking and user feedback

### Current Implementation

**Note:** Gemini models provide text-based analysis rather than direct image generation. The current implementation:

1. **Analyzes both images** (model + saree) using Gemini's vision capabilities
2. **Generates detailed descriptions** of how the saree would look on the model
3. **Returns analysis results** in a formatted display

### Future Enhancements

For actual image generation, consider:
- Using image generation models via OpenRouter (like DALL-E, Stable Diffusion)
- Combining Gemini analysis with image generation APIs
- Using specialized virtual try-on models

### Customizing the Integration

To modify the analysis prompt or model, edit `src/lib/openrouter.ts`:
- Update the `messages` array for different prompts
- Change the model to other vision-enabled models
- Modify temperature and token limits
- Add support for additional image analysis features

## Project Structure

```
src/
├── app/                    # Next.js app directory
│   ├── admin/             # Admin dashboard
│   ├── auth/              # Authentication pages
│   ├── api/               # API routes
│   ├── dashboard/         # Main dashboard (redirects to /)
│   └── settings/          # User settings
├── components/            # React components
│   ├── ui/                # Reusable UI components
│   ├── DashboardLayout.tsx
│   ├── TabManager.tsx
│   ├── ImageUploader.tsx
│   ├── ProcessingSection.tsx
│   ├── ResultsShowcase.tsx
│   └── ...
├── lib/                   # Utility libraries
│   ├── auth.ts           # NextAuth configuration
│   ├── prisma.ts         # Database client
│   └── usageTracker.ts   # Usage tracking utilities
├── stores/               # Zustand state stores
├── types/                # TypeScript type definitions
└── ...
```

## Database Schema

The application uses the following main entities:

- **Users**: Authentication and role management
- **Sessions**: Customer session management
- **Usage Records**: Request tracking and analytics
- **Preset Prompts**: Configurable generation prompts

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support and questions, please contact the development team or create an issue in the repository.