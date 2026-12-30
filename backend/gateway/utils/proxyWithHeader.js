import proxy from "express-http-proxy";

export const proxyWithHeader = (serverUrl, pathResolver) => {
    return proxy(serverUrl, {
        // Do not parse the incoming request body.
        // Preserve multipart/form-data uploads.
        parseReqBody: false,

        proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
            if (srcReq.user) {
                proxyReqOpts.headers["x-user-id"] =
                    srcReq.user.userId;
            }

            return proxyReqOpts;
        },

        proxyReqPathResolver: pathResolver
    });
};