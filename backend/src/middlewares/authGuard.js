import { getAuth } from "@clerk/express";

/*
|--------------------------------------------------------------------------
| Auth Guard (presign routes)
|--------------------------------------------------------------------------
|
| Runs BEFORE the rate limiters on /upload-url and /download-url.
|
| The rate limit key generators throw when there is no user or no
| organization. That throw happens inside the limiter, which is before the
| controller, so express-rate-limit hands it to Express's error handler and
| the request dies as a 500 HTML error page. The controller's own 401 and
| 403 checks never ran.
|
| This guard answers those two cases first, with the same status and the
| same body the controllers already send. With a user and an organization
| it only calls next(), so the limiters and controllers behave exactly as
| they did before.
|
*/
export const requireAuthAndOrg = (req, res, next) => {
  const auth = getAuth(req);

  if (!auth.userId) {
    return res
      .status(401)
      .json({ error: "You must be logged in to upload files." });
  }

  if (!auth.orgId) {
    return res
      .status(403)
      .json({ error: "You must select an Organization first." });
  }

  next();
};
