## ADDED Requirements

### Requirement: S3 client initialization
The system SHALL create a shared S3 client instance in `src/lib/s3.js` configured with `AWS_REGION` from environment variables. The AWS SDK SHALL read `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` automatically from environment.

#### Scenario: S3 client is available
- **WHEN** any API route imports from `src/lib/s3.js`
- **THEN** a configured S3Client instance is available for use

### Requirement: File upload to S3
The system SHALL provide an `uploadToS3(buffer, key, contentType)` function that uploads a file buffer to the S3 bucket specified by `AWS_S3_BUCKET` environment variable.

#### Scenario: Successful file upload
- **WHEN** `uploadToS3` is called with a valid buffer, key, and content type
- **THEN** the file is uploaded to S3 with the given key and content type

#### Scenario: Upload failure
- **WHEN** `uploadToS3` fails due to S3 error
- **THEN** the error is propagated to the calling API route for handling

### Requirement: File deletion from S3
The system SHALL provide a `deleteFromS3(key)` function that deletes an object from S3 by its key.

#### Scenario: Successful file deletion
- **WHEN** `deleteFromS3` is called with a valid key
- **THEN** the object is removed from the S3 bucket

#### Scenario: Deletion of non-existent key
- **WHEN** `deleteFromS3` is called with a key that does not exist
- **THEN** the function SHALL NOT throw an error (S3 delete is idempotent)

### Requirement: Signed URL generation for private files
The system SHALL provide a `getSignedDownloadUrl(key, expiresInSeconds)` function that generates a time-limited presigned GET URL for private file access. Default expiry SHALL be 3600 seconds (1 hour).

#### Scenario: Generate signed URL for task file download
- **WHEN** `getSignedDownloadUrl` is called with a task file key
- **THEN** a presigned URL is returned that grants temporary read access to the file

#### Scenario: Signed URL expires
- **WHEN** a signed URL is accessed after its expiry time
- **THEN** S3 returns an access denied error

### Requirement: CloudFront public URL generation
The system SHALL provide a `getPublicUrl(key)` function that returns `${CLOUDFRONT_DOMAIN}/${key}` for files that should be publicly accessible via CDN.

#### Scenario: Generate public URL for profile picture
- **WHEN** `getPublicUrl` is called with a profile picture key
- **THEN** a CloudFront URL is returned in the format `https://<distribution>.cloudfront.net/<key>`

### Requirement: Profile picture upload with resizing
The profile picture API route SHALL resize uploaded images to 300x300 pixels using `sharp`, convert to WebP format, and upload to S3 with key `profile-pictures/user_{userId}_{timestamp}.webp`. The stored URL SHALL be a CloudFront public URL.

#### Scenario: Upload and resize profile picture
- **WHEN** a user uploads a profile picture via `POST /api/auth/profile-picture`
- **THEN** the image is resized to 300x300, converted to WebP, uploaded to S3, and the CloudFront URL is stored in the database

#### Scenario: Invalid image format
- **WHEN** a user uploads a non-image file as profile picture
- **THEN** the API returns a 400 error with validation message

### Requirement: Report screenshot upload
The reports API route SHALL upload screenshots to S3 with key `reports/{userId}/report_{timestamp}` and store the CloudFront public URL in the database.

#### Scenario: Upload report with screenshot
- **WHEN** a user submits a daily report with a screenshot via `POST /api/reports`
- **THEN** the screenshot is uploaded to S3 and the CloudFront URL is stored as `screenshotUrl`

### Requirement: Task file upload
The files upload API route SHALL upload task files to S3 with key `tasks/{taskId}/{timestamp}_{sanitizedFilename}` and store the S3 key in the database for later signed URL generation.

#### Scenario: Upload task file
- **WHEN** a user uploads a file to a task via `POST /api/files/upload`
- **THEN** the file is uploaded to S3 and the S3 key is stored in `cloudinaryId` field

### Requirement: Task file download via signed URL
The file download API route SHALL generate a signed URL for the requested file and redirect the user to it.

#### Scenario: Download task file
- **WHEN** an authorized user requests `GET /api/files/download/{id}`
- **THEN** a signed URL with 1-hour expiry is generated and the user is redirected to it

### Requirement: Task file deletion
The file deletion endpoint SHALL delete the file from S3 using the stored key before removing the database record.

#### Scenario: Delete task file
- **WHEN** an authorized user deletes a file via `DELETE /api/files/{taskId}`
- **THEN** the file is deleted from S3 and the database record is removed
