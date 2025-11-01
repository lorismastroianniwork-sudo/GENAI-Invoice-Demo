sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageBox",

],
    function (Controller, MessageBox) {
        "use strict";

        return Controller.extend("project1.controller.BaseController", {
            onInit: function () {


            },
            getRouter: function () {
                return sap.ui.core.UIComponent.getRouterFor(this);
            },

            getModel: function (sName) {
                return this.getView().getModel(sName);
            },

            _getLocalText: function (text) {
                if (this.getModel("i18n")) {
                    return this.getModel("i18n").getProperty(text);
                }
                return text;
            },


            goToRoute: function (route, params, replaceHash) {
                if (!route) {
                    route = "";
                }
                if (!params) {
                    params = {};
                }
                if (typeof replaceHash !== 'boolean') {
                    replaceHash = true;
                }
                this.getRouter().navTo(route, params, replaceHash);
            },

            onNavBack: function () {
                history.go(-1);
            },

            oDataRead: async function (sEntitySet, urlParameters) {
                var oModel = this.getOwnerComponent().getModel('magazzino');
                return await new Promise(function (resolve, rejection) {
                    oModel.read(sEntitySet, {

                        urlParameters: urlParameters,

                        success: function (result) {
                            resolve(result.results);
                        },
                        error: function (error) {
                            MessageBox.error("Backend data read error.");
                            rejection(error);
                        },


                    })
                })
            },

            /**
            * Metodo per richiamare il servizio GET /document/jobs dell'API REST di DocumentAI
            * @param {string} sJobId - ID specifico del job (opzionale). Se non fornito, restituisce tutti i jobs
            * @returns {Promise} Promise che si risolve con i dati dei jobs
            */
            getDocumentJobs: function (sJobId, isFile) {
                var that = this;

                // Costruisci l'URL del servizio

                var appId = this.getOwnerComponent().getManifestEntry("/sap.app/id");
                var appPath = appId.replaceAll(".", "/");
                var appModulePath = jQuery.sap.getModulePath(appPath);
                var sServiceUrl = appModulePath + "/document-information-extraction/v1/document/jobs";
                if (sJobId) {
                    sServiceUrl += "/" + sJobId;
                }
                if (isFile) {
                    sServiceUrl += "/file?clientId=default";
                }

                // Mostra il BusyIndicator
                //BusyIndicator.show(0);
                if (isFile) {
                    return new Promise(function (resolve, reject) {
                        $.ajax({
                            xhrFields: {
                                responseType: 'blob'
                            },
                            url: sServiceUrl,
                            type: "GET",
                            headers: {
                                "Accept": "application/json",
                                "Content-Type": "application/pdf"
                            },
                            success: function (oData, textStatus, jqXHR) {
                                //BusyIndicator.hide();

                                // Log della risposta per debug
                                console.log("Document Jobs retrieved successfully:", oData);

                                // Mostra messaggio di successo
                                //MessageToast.show("Jobs recuperati con successo");


                                resolve(oData);
                            },
                            error: function (jqXHR, textStatus, errorThrown) {
                                //BusyIndicator.hide();

                                var sErrorMessage = "Errore durante il recupero dei jobs";

                                // Estrai il messaggio di errore dettagliato se disponibile
                                if (jqXHR.responseJSON && jqXHR.responseJSON.error) {
                                    sErrorMessage = jqXHR.responseJSON.error.message || sErrorMessage;
                                }

                                console.log("Error retrieving document jobs:", {
                                    status: jqXHR.status,
                                    statusText: jqXHR.statusText,
                                    response: jqXHR.responseText,
                                    error: errorThrown
                                });

                                MessageBox.error(sErrorMessage);
                                reject({
                                    status: jqXHR.status,
                                    message: sErrorMessage,
                                    details: jqXHR.responseText
                                });
                            }
                        });
                    });
                } else {
                    return new Promise(function (resolve, reject) {
                        $.ajax({
                            url: sServiceUrl,
                            type: "GET",
                            headers: {
                                "Accept": "application/json",
                                "Content-Type": "application/json"
                            },
                            success: function (oData, textStatus, jqXHR) {
                                //BusyIndicator.hide();

                                // Log della risposta per debug
                                console.log("Document Jobs retrieved successfully:", oData);

                                // Mostra messaggio di successo
                                //MessageToast.show("Jobs recuperati con successo");


                                resolve(oData);
                            },
                            error: function (jqXHR, textStatus, errorThrown) {
                                //BusyIndicator.hide();

                                var sErrorMessage = "Errore durante il recupero dei jobs";

                                // Estrai il messaggio di errore dettagliato se disponibile
                                if (jqXHR.responseJSON && jqXHR.responseJSON.error) {
                                    sErrorMessage = jqXHR.responseJSON.error.message || sErrorMessage;
                                }

                                console.log("Error retrieving document jobs:", {
                                    status: jqXHR.status,
                                    statusText: jqXHR.statusText,
                                    response: jqXHR.responseText,
                                    error: errorThrown
                                });

                                MessageBox.error(sErrorMessage);
                                reject({
                                    status: jqXHR.status,
                                    message: sErrorMessage,
                                    details: jqXHR.responseText
                                });
                            }
                        });
                    });
                }
            },

            /**
                 * funzione che genera un Blob (url interno) a partire dal base64 di un pdf
                 * per l'anteprima nel dialog finale
                 * @param {string} base64
                 * @returns {string}
                */
            _generateBlobFromBase64: function (blob) {
                var _pdfurl = URL.createObjectURL(blob);
                jQuery.sap.addUrlWhitelist("blob");
                return _pdfurl;
            },

            /**
           * Metodo per richiamare il servizio GET /document/jobs dell'API REST di DocumentAI
           * @param {string} sJobId - ID specifico del job (opzionale). Se non fornito, restituisce tutti i jobs
           * @returns {Promise} Promise che si risolve con i dati dei jobs
           */
            deleteDocumentJobs: function (aJobId) {
                var that = this;

                // Costruisci l'URL del servizio
                var appId = this.getOwnerComponent().getManifestEntry("/sap.app/id");
                var appPath = appId.replaceAll(".", "/");
                var appModulePath = jQuery.sap.getModulePath(appPath);
                var sServiceUrl = appModulePath + "/document-information-extraction/v1/document/jobs";

                return new Promise(function (resolve, reject) {
                    $.ajax({
                        url: sServiceUrl,
                        type: "DELETE",
                        headers: {
                            "Accept": "application/json",
                            "Content-Type": "application/json"
                        },
                        data: JSON.stringify({
                            value: aJobId
                        }),
                        success: function (oData, textStatus, jqXHR) {
                            //BusyIndicator.hide();

                            // Log della risposta per debug
                            console.log("Document Jobs deleted successfully:", oData);

                            // Mostra messaggio di successo
                            //MessageToast.show("Jobs cancellati con successo");


                            resolve(oData);
                        },
                        error: function (jqXHR, textStatus, errorThrown) {
                            //BusyIndicator.hide();

                            var sErrorMessage = "Errore durante la cancellazione dei jobs";

                            // Estrai il messaggio di errore dettagliato se disponibile
                            if (jqXHR.responseJSON && jqXHR.responseJSON.error) {
                                sErrorMessage = jqXHR.responseJSON.error.message || sErrorMessage;
                            }

                            console.log("Error deleting document jobs:", {
                                status: jqXHR.status,
                                statusText: jqXHR.statusText,
                                response: jqXHR.responseText,
                                error: errorThrown
                            });

                            MessageBox.error(sErrorMessage);
                            reject({
                                status: jqXHR.status,
                                message: sErrorMessage,
                                details: jqXHR.responseText
                            });
                        }
                    });
                });
            },

            modifyDocumentJobs: function (sJobId, oPayload) {
                var that = this;

                // Costruisci l'URL del servizio per la conferma con i dati modificati
                var appId = this.getOwnerComponent().getManifestEntry("/sap.app/id");
                var appPath = appId.replaceAll(".", "/");
                var appModulePath = jQuery.sap.getModulePath(appPath);
                var sServiceUrl = appModulePath + "/document-information-extraction/v1/document/jobs";
                if (sJobId) {
                    sServiceUrl += "/" + sJobId;
                }

                return new Promise(function (resolve, reject) {
                    $.ajax({
                        url: sServiceUrl,
                        type: "POST",
                        headers: {
                            "Accept": "application/json",
                            "Content-Type": "application/json"
                        },
                        data: JSON.stringify(oPayload),
                        success: function (oData, textStatus, jqXHR) {
                            //BusyIndicator.hide();

                            // Log della risposta per debug
                            console.log("Document Jobs modified successfully:", oData);

                            // Mostra messaggio di successo
                            //MessageToast.show("Jobs modificati con successo");

                            resolve(oData);
                        },
                        error: function (jqXHR, textStatus, errorThrown) {
                            //BusyIndicator.hide();

                            var sErrorMessage = "Errore durante la modifica dei jobs";

                            // Estrai il messaggio di errore dettagliato se disponibile
                            if (jqXHR.responseJSON && jqXHR.responseJSON.error) {
                                sErrorMessage = jqXHR.responseJSON.error.message || sErrorMessage;
                            }

                            console.log("Error modifying document jobs:", {
                                status: jqXHR.status,
                                statusText: jqXHR.statusText,
                                response: jqXHR.responseText,
                                error: errorThrown
                            });

                            MessageBox.error(sErrorMessage);
                            reject({
                                status: jqXHR.status,
                                message: sErrorMessage,
                                details: jqXHR.responseText
                            });
                        }
                    });
                });

            },

            confirmDocumentJobs: function (sJobId) {
                var that = this;

                // Costruisci l'URL del servizio

                var appId = this.getOwnerComponent().getManifestEntry("/sap.app/id");
                var appPath = appId.replaceAll(".", "/");
                var appModulePath = jQuery.sap.getModulePath(appPath);
                var sServiceUrl = appModulePath + "/document-information-extraction/v1/document/jobs";
                if (sJobId) {
                    sServiceUrl += "/" + sJobId + "/confirm";
                }

                return new Promise(function (resolve, reject) {
                    $.ajax({
                        url: sServiceUrl,
                        type: "POST",
                        headers: {
                            "Accept": "application/json",
                            "Content-Type": "application/json"
                        },
                        success: function (oData, textStatus, jqXHR) {
                            //BusyIndicator.hide();

                            // Log della risposta per debug
                            console.log("Document Jobs retrieved successfully:", oData);

                            // Mostra messaggio di successo
                            //MessageToast.show("Jobs recuperati con successo");


                            resolve(oData);
                        },
                        error: function (jqXHR, textStatus, errorThrown) {
                            //BusyIndicator.hide();

                            var sErrorMessage = "Errore durante il recupero dei jobs";

                            // Estrai il messaggio di errore dettagliato se disponibile
                            if (jqXHR.responseJSON && jqXHR.responseJSON.error) {
                                sErrorMessage = jqXHR.responseJSON.error.message || sErrorMessage;
                            }

                            console.log("Error retrieving document jobs:", {
                                status: jqXHR.status,
                                statusText: jqXHR.statusText,
                                response: jqXHR.responseText,
                                error: errorThrown
                            });

                            MessageBox.error(sErrorMessage);
                            reject({
                                status: jqXHR.status,
                                message: sErrorMessage,
                                details: jqXHR.responseText
                            });
                        }
                    });
                });

            },

            uploadDocumentJobs: function (oFile) {
                var that = this;

                // Costruisci l'URL del servizio
                var optionsPayload = {
                    documentType: "custom",
                    schemaName: "invoice_schema",
                    clientId: "default"
                };

                var formData = new FormData();
                formData.append("file", oFile);
                formData.append("options", JSON.stringify(optionsPayload));

                var appId = this.getOwnerComponent().getManifestEntry("/sap.app/id");
                var appPath = appId.replaceAll(".", "/");
                var appModulePath = jQuery.sap.getModulePath(appPath);
                var sServiceUrl = appModulePath + "/document-information-extraction/v1/document/jobs";
               

                return new Promise(function (resolve, reject) {
                    $.ajax({
                        url: sServiceUrl,
                        type: "POST",
                        headers: {
                            "Accept": "application/json"
                        },
                        data: formData,
                        processData: false,
                        contentType: false,
                        success: function (oData, textStatus, jqXHR) {
                            //BusyIndicator.hide();

                            // Log della risposta per debug
                            console.log("Document uploaded successfully:", oData);

                            // Mostra messaggio di successo
                            //MessageToast.show("Upload completato con successo");

                            resolve(oData);
                        },
                        error: function (jqXHR, textStatus, errorThrown) {
                            //BusyIndicator.hide();

                            var sErrorMessage = "Errore durante l'upload del documento";

                            // Estrai il messaggio di errore dettagliato se disponibile
                            if (jqXHR.responseJSON && jqXHR.responseJSON.error) {
                                sErrorMessage = jqXHR.responseJSON.error.message || sErrorMessage;
                            }

                            console.log("Error uploading document:", {
                                status: jqXHR.status,
                                statusText: jqXHR.statusText,
                                response: jqXHR.responseText,
                                error: errorThrown
                            });

                            MessageBox.error(sErrorMessage);
                            reject({
                                status: jqXHR.status,
                                message: sErrorMessage,
                                details: jqXHR.responseText
                            });
                        }
                    });
                });

            },

        });
    });
